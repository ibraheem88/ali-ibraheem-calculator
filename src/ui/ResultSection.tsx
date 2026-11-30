import { useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import type { SplitOutcome, SplitResult } from '../split/calculate'
import { formatCents } from '../split/money'
import { breakdownLines, owesLines, payerLine, summaryText, tipLabel } from '../split/summary'
import { Button, Section } from './components'
import { copyText } from './copyText'
import { colors, radius, space } from './theme'

/**
 * The result area. While anything is missing or invalid it lists what to fix
 * and shows no shares (S-9, S-11). Otherwise it shows the summary, who owes
 * what (S-2), each person's breakdown (S-8) and "Copy summary" (S-12).
 */
export function ResultSection({ outcome }: { outcome: SplitOutcome }) {
  if (outcome.status === 'invalid') {
    const hasFieldErrors =
      !!outcome.fieldErrors.subtotal ||
      !!outcome.fieldErrors.tax ||
      !!outcome.fieldErrors.tip ||
      Object.keys(outcome.fieldErrors.itemPrices).length > 0
    return (
      <Section title="Split">
        <Text style={styles.muted}>To see the split:</Text>
        <View accessibilityLiveRegion="polite" style={styles.problems}>
          {outcome.problems.map((problem) => (
            <Text key={problem} style={styles.problem}>
              • {problem}
            </Text>
          ))}
          {hasFieldErrors ? <Text style={styles.problem}>• Fix the errors marked above</Text> : null}
        </View>
      </Section>
    )
  }
  // Keyed by the summary text, so the copy status resets whenever the result changes.
  const text = summaryText(outcome.result)
  return <Result key={text} result={outcome.result} text={text} />
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, strong ? styles.strong : null]}>{label}</Text>
      <Text style={[styles.rowValue, strong ? styles.strong : null]}>{value}</Text>
    </View>
  )
}

function Result({ result, text }: { result: SplitResult; text: string }) {
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function onCopy() {
    setCopy((await copyText(text)) ? 'copied' : 'failed')
  }

  return (
    <Section title="Split">
      <View>
        <Row label="Subtotal" value={formatCents(result.subtotalCents)} />
        <Row label="Tax" value={formatCents(result.taxCents)} />
        <Row label={tipLabel(result)} value={formatCents(result.tipCents)} />
        <Row label="Total" value={formatCents(result.totalCents)} strong />
      </View>

      <View style={styles.owes}>
        {owesLines(result).map((line, i) => (
          <Text key={i} style={styles.owesLine}>
            {line}
          </Text>
        ))}
        <Text style={styles.payerLine}>{payerLine(result)}</Text>
      </View>

      {result.shares.map((share) => (
        <View key={share.personId} style={styles.person}>
          <View style={styles.row}>
            <Text style={[styles.personName, styles.strong]} numberOfLines={1}>
              {share.name}
              {share.isPayer ? ' (paid)' : ''}
            </Text>
            <Text style={[styles.rowValue, styles.strong]}>{formatCents(share.shareCents)}</Text>
          </View>
          {breakdownLines(share).map((line, i) => (
            <Text key={i} style={styles.breakdown}>
              {line}
            </Text>
          ))}
          <Text style={styles.breakdown}>Total {formatCents(share.shareCents)}</Text>
        </View>
      ))}

      <Button label="Copy summary" onPress={onCopy} variant="primary" />
      {copy === 'copied' ? (
        <Text style={styles.copied} accessibilityLiveRegion="polite">
          Copied
        </Text>
      ) : null}
      {copy === 'failed' ? (
        <View style={styles.fallback}>
          <Text style={styles.failed} accessibilityLiveRegion="polite">
            Couldn't copy. Select the text below and copy it.
          </Text>
          <TextInput
            style={styles.fallbackText}
            value={text}
            multiline
            editable={false}
            selectTextOnFocus
            accessibilityLabel="Summary text"
          />
        </View>
      ) : null}
    </Section>
  )
}

const styles = StyleSheet.create({
  muted: { color: colors.muted, fontSize: 15 },
  problems: { gap: space.xs },
  problem: { color: colors.text, fontSize: 16, lineHeight: 22 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.md, paddingVertical: 3 },
  rowLabel: { fontSize: 16, color: colors.text, flexShrink: 1 },
  rowValue: { fontSize: 16, color: colors.text, fontVariant: ['tabular-nums'] },
  strong: { fontWeight: '700' },
  owes: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius,
    padding: space.md,
    gap: space.xs,
  },
  owesLine: { fontSize: 16, color: colors.text },
  payerLine: { fontSize: 15, color: colors.accent, fontWeight: '600', marginTop: space.xs },
  person: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: space.md,
    gap: 2,
  },
  personName: { fontSize: 16, color: colors.text, flexShrink: 1 },
  breakdown: { fontSize: 15, color: colors.muted, fontVariant: ['tabular-nums'] },
  copied: { color: colors.accent, fontWeight: '600', textAlign: 'center', fontSize: 15 },
  fallback: { gap: space.sm },
  failed: { color: colors.error, fontSize: 15 },
  fallbackText: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: space.md,
    fontSize: 14,
    color: colors.text,
    minHeight: 200,
    textAlignVertical: 'top',
    fontFamily: 'monospace',
  },
})
