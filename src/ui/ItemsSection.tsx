import { StyleSheet, Text, View } from 'react-native'
import type { ItemInput, PersonInput } from '../split/calculate'
import { formatCents, parseAmount } from '../split/money'
import { Button, Chip, RemoveButton, RowInput, Section } from './components'
import { colors, radius, space } from './theme'

interface Props {
  items: ItemInput[]
  people: PersonInput[]
  /** Errors next to item prices, keyed by item id. */
  priceErrors: Record<string, string>
  onChange: (id: string, change: Partial<ItemInput>) => void
  onToggle: (itemId: string, personId: string) => void
  onAdd: () => void
  onRemove: (id: string) => void
}

/** The subtotal is the sum of the items (S-3); shown only when every price is valid. */
function itemSubtotal(items: ItemInput[]): string | null {
  let sum = 0
  for (const item of items) {
    const parsed = parseAmount(item.price)
    if (!parsed.ok) return null
    sum += parsed.value
  }
  return formatCents(sum)
}

/** S-3, S-4, S-5: items from the receipt and who had each one. */
export function ItemsSection({ items, people, priceErrors, onChange, onToggle, onAdd, onRemove }: Props) {
  const subtotal = items.length > 0 ? itemSubtotal(items) : null
  return (
    <Section title="Items">
      {items.length === 0 ? <Text style={styles.empty}>Add each item from the receipt.</Text> : null}
      {items.map((item, index) => {
        const error = priceErrors[item.id]
        const count = item.sharedBy.length
        return (
          <View key={item.id} style={styles.card}>
            <View style={styles.row}>
              <RowInput
                value={item.name}
                onChangeText={(name) => onChange(item.id, { name })}
                label={`Name of item ${index + 1}`}
                invalid={item.name.trim() === ''}
                flex={3}
              />
              <RowInput
                value={item.price}
                onChangeText={(price) => onChange(item.id, { price })}
                label={`Price of ${item.name || `item ${index + 1}`}`}
                placeholder="0.00"
                numeric
                invalid={!!error}
                flex={2}
              />
              <RemoveButton onPress={() => onRemove(item.id)} label={`Remove ${item.name || `item ${index + 1}`}`} />
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Text style={[styles.who, count === 0 ? styles.whoMissing : null]}>
              {count === 0 ? 'Who had this? Tap at least one person.' : count > 1 ? `Shared by ${count}` : 'Who had this?'}
            </Text>
            <View style={styles.chips}>
              {people.map((person) => (
                <Chip
                  key={person.id}
                  label={person.name}
                  selected={item.sharedBy.includes(person.id)}
                  onPress={() => onToggle(item.id, person.id)}
                />
              ))}
            </View>
          </View>
        )
      })}
      <Button label="Add item" onPress={onAdd} />
      <View style={styles.subtotalRow}>
        <Text style={styles.subtotalLabel}>Subtotal (sum of items)</Text>
        <Text style={styles.subtotalValue}>{subtotal ?? '—'}</Text>
      </View>
    </Section>
  )
}

const styles = StyleSheet.create({
  empty: { color: colors.muted, fontSize: 15 },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    padding: space.md,
    gap: space.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  error: { color: colors.error, fontSize: 14 },
  who: { color: colors.muted, fontSize: 14 },
  whoMissing: { color: colors.error },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  subtotalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: space.xs },
  subtotalLabel: { fontSize: 16, color: colors.text },
  subtotalValue: { fontSize: 16, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
})
