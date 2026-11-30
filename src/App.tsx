import { StatusBar } from 'expo-status-bar'
import { useMemo, useRef, useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { type BillInput, type ItemInput, type SplitMode, calculateSplit } from './split/calculate'
import { formatCents } from './split/money'
import { MAX_PEOPLE, nextItemName, nextPersonName } from './split/names'
import { Field, Section, Segmented } from './ui/components'
import { ItemsSection } from './ui/ItemsSection'
import { PeopleSection } from './ui/PeopleSection'
import { ResultSection } from './ui/ResultSection'
import { colors, space } from './ui/theme'

const INITIAL: BillInput = {
  mode: 'even',
  people: [{ id: 'p1', name: 'Me' }],
  subtotal: '',
  tax: '',
  tip: '',
  items: [],
}

export default function App() {
  const [bill, setBill] = useState<BillInput>(INITIAL)
  const nextId = useRef(2)
  const newId = (prefix: string) => `${prefix}${nextId.current++}`

  // Recalculated on every change, so a result never outlives its inputs (S-11).
  const outcome = useMemo(() => calculateSplit(bill), [bill])
  const fieldErrors = outcome.status === 'invalid' ? outcome.fieldErrors : { itemPrices: {} }

  const update = (change: Partial<BillInput>) => setBill((b) => ({ ...b, ...change }))

  // People (S-2)
  const addPerson = () =>
    setBill((b) =>
      b.people.length >= MAX_PEOPLE
        ? b
        : { ...b, people: [...b.people, { id: newId('p'), name: nextPersonName(b.people.map((p) => p.name)) }] },
    )
  const renamePerson = (id: string, name: string) =>
    setBill((b) => ({ ...b, people: b.people.map((p) => (p.id === id ? { ...p, name } : p)) }))
  const removePerson = (id: string) =>
    setBill((b) => ({
      ...b,
      people: b.people.filter((p) => p.id !== id),
      // An item only this person had becomes unassigned (S-4).
      items: b.items.map((item) => ({ ...item, sharedBy: item.sharedBy.filter((pid) => pid !== id) })),
    }))

  // Items (S-3, S-5)
  const addItem = () =>
    setBill((b) => ({
      ...b,
      items: [...b.items, { id: newId('i'), name: nextItemName(b.items.map((i) => i.name)), price: '', sharedBy: [] }],
    }))
  const changeItem = (id: string, change: Partial<ItemInput>) =>
    setBill((b) => ({ ...b, items: b.items.map((item) => (item.id === id ? { ...item, ...change } : item)) }))
  const toggleSharer = (itemId: string, personId: string) =>
    setBill((b) => ({
      ...b,
      items: b.items.map((item) => {
        if (item.id !== itemId) return item
        const has = item.sharedBy.includes(personId)
        // Keep sharers in list order, so the breakdown reads the same way round.
        const sharedBy = has
          ? item.sharedBy.filter((id) => id !== personId)
          : b.people.map((p) => p.id).filter((id) => id === personId || item.sharedBy.includes(id))
        return { ...item, sharedBy }
      }),
    }))
  const removeItem = (id: string) => setBill((b) => ({ ...b, items: b.items.filter((item) => item.id !== id) }))

  const tipHint =
    outcome.status === 'ok' ? `Tip comes to ${formatCents(outcome.result.tipCents)}` : 'Percentage of the subtotal before tax'

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <StatusBar style="dark" />
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <View style={styles.column}>
            <View style={styles.header}>
              <Text style={styles.title} accessibilityRole="header">
                Bill Splitter
              </Text>
              <Text style={styles.subtitle}>You paid for the group. See who owes you what.</Text>
            </View>

            <PeopleSection people={bill.people} onAdd={addPerson} onRename={renamePerson} onRemove={removePerson} />

            {/* Same order as a receipt: what was ordered, then tax, then tip. */}
            <Section title="How to split">
              <Segmented<SplitMode>
                options={[
                  { value: 'even', label: 'Evenly' },
                  { value: 'items', label: 'By item' },
                ]}
                value={bill.mode}
                onChange={(mode) => update({ mode })}
              />
              {bill.mode === 'even' ? (
                <Field
                  label="Subtotal (before tax and tip)"
                  value={bill.subtotal}
                  onChangeText={(subtotal) => update({ subtotal })}
                  error={fieldErrors.subtotal}
                  placeholder="0.00"
                  numeric
                />
              ) : null}
            </Section>

            {bill.mode === 'items' ? (
              <ItemsSection
                items={bill.items}
                people={bill.people}
                priceErrors={fieldErrors.itemPrices}
                onAdd={addItem}
                onChange={changeItem}
                onToggle={toggleSharer}
                onRemove={removeItem}
              />
            ) : null}

            <Section title="Tax and tip">
              <Field
                label="Tax (from the receipt)"
                value={bill.tax}
                onChangeText={(tax) => update({ tax })}
                error={fieldErrors.tax}
                placeholder="0.00"
                numeric
              />
              <Field
                label="Tip"
                value={bill.tip}
                onChangeText={(tip) => update({ tip })}
                error={fieldErrors.tip}
                placeholder="0"
                suffix="%"
                hint={tipHint}
                numeric
              />
            </Section>

            <ResultSection outcome={outcome} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: space.lg, paddingBottom: 48 },
  // Phone width first; on a wide browser window the column stays phone-like.
  column: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: space.lg },
  header: { gap: space.xs, paddingVertical: space.sm },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 16, color: colors.muted },
})
