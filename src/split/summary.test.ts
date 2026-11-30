import { describe, expect, it } from 'vitest'
import { type BillInput, calculateSplit } from './calculate'
import { summaryText } from './summary'

const people = [
  { id: 'me', name: 'Me' },
  { id: 'sam', name: 'Sam' },
  { id: 'kim', name: 'Kim' },
]

function summaryOf(input: BillInput): string {
  const outcome = calculateSplit(input)
  if (outcome.status !== 'ok') throw new Error('expected a result')
  return summaryText(outcome.result)
}

describe('S-12 copy summary', () => {
  it('matches the example in the acceptance criteria exactly', () => {
    const text = summaryOf({ mode: 'even', people, subtotal: '100', tax: '0', tip: '0', items: [] })
    expect(text).toBe(
      [
        'Bill split (even)',
        'Subtotal 100.00',
        'Tax 0.00',
        'Tip (0% of 100.00) 0.00',
        'Total 100.00',
        '',
        'Sam owes Me 33.33',
        'Kim owes Me 33.33',
        'Me paid 100.00. Own share 33.34. Gets back 66.66.',
        '',
        'Me: 33.34',
        '  100.00 ÷ 3 = 33.33',
        '  Rounding +0.01',
        'Sam: 33.33',
        '  100.00 ÷ 3 = 33.33',
        'Kim: 33.33',
        '  100.00 ÷ 3 = 33.33',
      ].join('\n'),
    )
  })

  it('uses the S-8 breakdown lines in items mode, including "No items"', () => {
    const text = summaryOf({
      mode: 'items',
      people,
      subtotal: '',
      tax: '1.00',
      tip: '12.5',
      items: [
        { id: '1', name: 'Pizza', price: '20.00', sharedBy: ['me', 'sam'] },
        { id: '2', name: 'Soup', price: '8.00', sharedBy: ['sam'] },
      ],
    })
    expect(text).toBe(
      [
        'Bill split (by item)',
        'Subtotal 28.00',
        'Tax 1.00',
        'Tip (12.5% of 28.00) 3.50',
        'Total 32.50',
        '',
        'Sam owes Me 20.89',
        'Kim owes Me 0.00',
        'Me paid 32.50. Own share 11.61. Gets back 20.89.',
        '',
        'Me: 11.61',
        '  Pizza 20.00 ÷ 2',
        '  Items 10.00',
        '  Tax and tip 1.60',
        '  Rounding +0.01',
        'Sam: 20.89',
        '  Pizza 20.00 ÷ 2',
        '  Soup 8.00',
        '  Items 18.00',
        '  Tax and tip 2.89',
        'Kim: 0.00',
        '  No items',
        '  Items 0.00',
        '  Tax and tip 0.00',
      ].join('\n'),
    )
  })
})
