import { type ReactNode, useState } from 'react'
import { Platform, Pressable, StyleSheet, Text, TextInput, type TextStyle, View } from 'react-native'
import { TAP, colors, radius, space } from './theme'

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  )
}

interface FieldProps {
  label: string
  value: string
  onChangeText: (text: string) => void
  /** Error shown under the field (S-9). */
  error?: string
  /** Numeric fields get the decimal keypad. */
  numeric?: boolean
  /** Text shown inside the field after the value, e.g. "%". */
  suffix?: string
  placeholder?: string
  hint?: string
}

export function Field({ label, value, onChangeText, error, numeric, suffix, placeholder, hint }: FieldProps) {
  const [focused, setFocused] = useState(false)
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, focused ? styles.focused : null, error ? styles.inputRowError : null]}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          accessibilityLabel={label}
          {...(numeric ? { keyboardType: 'decimal-pad' as const, inputMode: 'decimal' as const } : {})}
          autoCorrect={false}
        />
        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  )
}

/** A bare text input for use inside rows (names, item prices). */
export function RowInput(props: {
  value: string
  onChangeText: (text: string) => void
  label: string
  numeric?: boolean
  invalid?: boolean
  flex?: number
  placeholder?: string
}) {
  return (
    <TextInput
      style={[styles.rowInput, { flex: props.flex ?? 1 }, props.invalid ? styles.inputRowError : null]}
      value={props.value}
      onChangeText={props.onChangeText}
      accessibilityLabel={props.label}
      placeholder={props.placeholder}
      placeholderTextColor={colors.muted}
      autoCorrect={false}
      {...(props.numeric ? { keyboardType: 'decimal-pad' as const, inputMode: 'decimal' as const } : {})}
    />
  )
}

export function Button({
  label,
  onPress,
  disabled,
  variant = 'secondary',
  accessibilityLabel,
}: {
  label: string
  onPress: () => void
  disabled?: boolean
  variant?: 'primary' | 'secondary'
  accessibilityLabel?: string
}) {
  const primary = variant === 'primary'
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonSecondary,
        pressed && !disabled ? styles.pressed : null,
        disabled ? styles.disabled : null,
      ]}
    >
      <Text style={[styles.buttonText, primary ? styles.buttonTextPrimary : null]}>{label}</Text>
    </Pressable>
  )
}

/** Square remove button for list rows. */
export function RemoveButton({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [styles.remove, pressed ? styles.pressed : null]}
    >
      <Text style={styles.removeText}>×</Text>
    </Pressable>
  )
}

/** Toggle used for "who had this item" (S-3, S-5). */
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.chip, selected ? styles.chipSelected : null, pressed ? styles.pressed : null]}
    >
      <Text style={[styles.chipText, selected ? styles.chipTextSelected : null]} numberOfLines={1}>
        {selected ? '✓ ' : ''}
        {label || ' '}
      </Text>
    </Pressable>
  )
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <View style={styles.segmented} accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            style={[styles.segment, selected ? styles.segmentSelected : null]}
          >
            <Text style={[styles.segmentText, selected ? styles.segmentTextSelected : null]}>{option.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: space.lg,
    gap: space.md,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  field: { gap: space.xs },
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.card,
    minHeight: TAP,
    paddingHorizontal: space.md,
  },
  focused: { borderColor: colors.accent, borderWidth: 2, paddingHorizontal: space.md - 1 },
  inputRowError: { borderColor: colors.error, backgroundColor: colors.errorSoft },
  // The box around the input shows focus, so the browser's own outline on the
  // inner input is removed. Web only: React Native Web accepts outlineStyle
  // 'none', but React Native's types only list the native values, hence the cast.
  input: {
    flex: 1,
    fontSize: 18,
    color: colors.text,
    minHeight: TAP,
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : {}),
  },
  suffix: { fontSize: 18, color: colors.muted, marginLeft: space.xs },
  error: { color: colors.error, fontSize: 14 },
  hint: { color: colors.muted, fontSize: 14 },
  rowInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    minHeight: TAP,
    paddingHorizontal: space.md,
    fontSize: 17,
    color: colors.text,
    backgroundColor: colors.card,
    minWidth: 0,
  },
  button: {
    minHeight: TAP,
    borderRadius: 10,
    paddingHorizontal: space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimary: { backgroundColor: colors.accent },
  buttonSecondary: { backgroundColor: colors.accentSoft },
  buttonText: { fontSize: 16, fontWeight: '600', color: colors.accent },
  buttonTextPrimary: { color: '#FFFFFF' },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
  remove: {
    width: TAP,
    height: TAP,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  removeText: { fontSize: 24, lineHeight: 26, color: colors.muted },
  chip: {
    minHeight: 44,
    paddingHorizontal: space.md,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    maxWidth: '100%',
  },
  chipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontSize: 15, color: colors.text },
  chipTextSelected: { color: '#FFFFFF', fontWeight: '600' },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 3,
  },
  segment: { flex: 1, minHeight: TAP - 4, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  segmentSelected: { backgroundColor: colors.card, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segmentText: { fontSize: 16, color: colors.muted, fontWeight: '600' },
  segmentTextSelected: { color: colors.text },
})
