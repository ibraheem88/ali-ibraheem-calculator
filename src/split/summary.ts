// Plain text summary for "Copy summary" (S-12). The breakdown lines are the
// same ones the result screen shows (S-8), so they live here and the UI reuses them.

import type { PersonShare, SplitResult } from './calculate'
import { formatCents, formatPercent } from './money'

/** The breakdown lines for one person, as shown on screen and in the summary (S-8). */
export function breakdownLines(share: PersonShare): string[] {
  const lines: string[] = []
  const b = share.breakdown
  if (b.kind === 'even') {
    lines.push(`${formatCents(b.totalCents)} ÷ ${b.peopleCount} = ${formatCents(b.baseCents)}`)
  } else {
    if (b.items.length === 0) lines.push('No items')
    for (const item of b.items) {
      const shared = item.sharedByCount > 1 ? ` ÷ ${item.sharedByCount}` : ''
      lines.push(`${item.name} ${formatCents(item.priceCents)}${shared}`)
    }
    lines.push(`Items ${formatCents(b.itemsCents)}`)
    lines.push(`Tax and tip ${formatCents(b.taxAndTipCents)}`)
  }
  if (share.roundingCents > 0) lines.push(`Rounding +${formatCents(share.roundingCents)}`)
  return lines
}

/** "Tip (15% of 80.00)". */
export function tipLabel(result: SplitResult): string {
  return `Tip (${formatPercent(result.tipBasisPoints)}% of ${formatCents(result.subtotalCents)})`
}

/** "Me paid 100.00. Own share 33.34. Gets back 66.66." (S-2) */
export function payerLine(result: SplitResult): string {
  const payer = result.shares[0]
  return `${payer.name} paid ${formatCents(result.totalCents)}. Own share ${formatCents(payer.shareCents)}. Gets back ${formatCents(result.payerGetsBackCents)}.`
}

/** "Sam owes Me 33.33" for everyone but the Payer (S-2). */
export function owesLines(result: SplitResult): string[] {
  const payer = result.shares[0]
  return result.shares.slice(1).map((s) => `${s.name} owes ${payer.name} ${formatCents(s.shareCents)}`)
}

export function summaryText(result: SplitResult): string {
  const lines = [
    `Bill split (${result.mode === 'even' ? 'even' : 'by item'})`,
    `Subtotal ${formatCents(result.subtotalCents)}`,
    `Tax ${formatCents(result.taxCents)}`,
    `${tipLabel(result)} ${formatCents(result.tipCents)}`,
    `Total ${formatCents(result.totalCents)}`,
    '',
    ...owesLines(result),
    payerLine(result),
    '',
  ]
  for (const share of result.shares) {
    lines.push(`${share.name}: ${formatCents(share.shareCents)}`)
    for (const line of breakdownLines(share)) lines.push(`  ${line}`)
  }
  return lines.join('\n')
}
