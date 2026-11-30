import { StyleSheet, Text, View } from 'react-native'
import type { PersonInput } from '../split/calculate'
import { MAX_PEOPLE } from '../split/names'
import { Button, RemoveButton, RowInput, Section } from './components'
import { colors, space } from './theme'

interface Props {
  people: PersonInput[]
  onRename: (id: string, name: string) => void
  onAdd: () => void
  onRemove: (id: string) => void
}

/** S-2: the people list, with the Payer first and marked as having paid. */
export function PeopleSection({ people, onRename, onAdd, onRemove }: Props) {
  const full = people.length >= MAX_PEOPLE
  return (
    <Section title="People">
      {people.map((person, index) => {
        const isPayer = index === 0
        return (
          <View key={person.id} style={styles.row}>
            <RowInput
              value={person.name}
              onChangeText={(name) => onRename(person.id, name)}
              label={isPayer ? 'Name of the person who paid' : `Name of person ${index + 1}`}
              invalid={person.name.trim() === ''}
            />
            {isPayer ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Paid the bill</Text>
              </View>
            ) : (
              <RemoveButton onPress={() => onRemove(person.id)} label={`Remove ${person.name || `person ${index + 1}`}`} />
            )}
          </View>
        )
      })}
      <Button label="Add person" onPress={onAdd} disabled={full} />
      {full ? <Text style={styles.note}>Up to {MAX_PEOPLE} people</Text> : null}
    </Section>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  badge: {
    backgroundColor: colors.accentSoft,
    borderRadius: 8,
    paddingHorizontal: space.sm,
    paddingVertical: 6,
  },
  badgeText: { color: colors.accent, fontWeight: '600', fontSize: 13 },
  note: { color: colors.muted, fontSize: 14, textAlign: 'center' },
})
