// One describe block per user story in docs/user-stories.md.
import { describe, expect, it } from 'vitest'
import { type BillInput, type SplitOutcome, type SplitResult, MESSAGES, calculateSplit } from './calculate'
import { formatCents } from './money'

// ---------- helpers ----------

const id = (name: string) => name.toLowerCase()

function even(opts: { people?: string[]; subtotal?: string; tax?: string; tip?: string } = {}): BillInput {
  return {
    mode: 'even',
    people: (opts.people ?? ['Me', 'Sam', 'Kim']).map((name) => ({ id: id(name), name })),
    subtotal: opts.subtotal ?? '100',
    tax: opts.tax ?? '0',
    tip: opts.tip ?? '0',
    items: [],
  }
}

type ItemSpec = [name: string, price: string, sharedBy: string[]]

function byItem(
  items: ItemSpec[],
  opts: { people?: string[]; tax?: string; tip?: string } = {},
): BillInput {
  return {
    mode: 'items',
    people: (opts.people ?? ['Me', 'Sam', 'Kim']).map((name) => ({ id: id(name), name })),
    subtotal: '',
    tax: opts.tax ?? '0',
    tip: opts.tip ?? '0',
    items: items.map(([name, price, sharedBy], i) => ({
      id: `item-${i + 1}`,
      name,
      price,
      sharedBy: sharedBy.map(id),
    })),
  }
}

function ok(outcome: SplitOutcome): SplitResult {
  if (outcome.status !== 'ok') {
    throw new Error(`expected a result, got ${JSON.stringify(outcome)}`)
  }
  return outcome.result
}

/** { Me: '33.34', Sam: '33.33', ... } */
function sharesOf(result: SplitResult): Record<string, string> {
  return Object.fromEntries(result.shares.map((s) => [s.name, formatCents(s.shareCents)]))
}

function invalid(outcome: SplitOutcome) {
  if (outcome.status !== 'invalid') throw new Error('expected no result')
  return outcome
}

// ---------- stories ----------

describe('S-1 even split', () => {
  it('splits 100 three ways as 33.34, 33.33, 33.33', () => {
    const result = ok(calculateSplit(even({ subtotal: '100' })))
    expect(sharesOf(result)).toEqual({ Me: '33.34', Sam: '33.33', Kim: '33.33' })
    expect(result.totalCents).toBe(10000)
  })

  it('includes tax and tip: 80.00 + 6.40 + 15% between 4 is 24.60 each', () => {
    const result = ok(calculateSplit(even({ people: ['Me', 'A', 'B', 'C'], subtotal: '80.00', tax: '6.40', tip: '15' })))
    expect(result.subtotalCents).toBe(8000)
    expect(result.taxCents).toBe(640)
    expect(result.tipCents).toBe(1200)
    expect(result.totalCents).toBe(9840)
    expect(result.shares.map((s) => s.shareCents)).toEqual([2460, 2460, 2460, 2460])
  })

  it('splits 0.01 three ways as 0.01, 0.00, 0.00', () => {
    const result = ok(calculateSplit(even({ people: ['Me', 'Person 2', 'Person 3'], subtotal: '0.01' })))
    expect(sharesOf(result)).toEqual({ Me: '0.01', 'Person 2': '0.00', 'Person 3': '0.00' })
  })

  it('never has two shares more than 0.01 apart', () => {
    const result = ok(calculateSplit(even({ people: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], subtotal: '100', tax: '7.77', tip: '18' })))
    const cents = result.shares.map((s) => s.shareCents)
    expect(Math.max(...cents) - Math.min(...cents)).toBeLessThanOrEqual(1)
  })

  it('rejects a subtotal of 0', () => {
    const outcome = invalid(calculateSplit(even({ subtotal: '0' })))
    expect(outcome.fieldErrors.subtotal).toBe(MESSAGES.subtotalZero)
  })

  it('rounds once on the bill total, not on each part: 100 + 10 + 10% split 3 ways is 40.00 each', () => {
    const result = ok(calculateSplit(even({ subtotal: '100', tax: '10', tip: '10' })))
    expect(sharesOf(result)).toEqual({ Me: '40.00', Sam: '40.00', Kim: '40.00' })
  })
})

describe('S-2 the Payer in the people list', () => {
  it('shows what the Payer gets back after their own share', () => {
    const result = ok(calculateSplit(even({ subtotal: '100' })))
    expect(result.shares[0].isPayer).toBe(true)
    expect(result.shares.slice(1).every((s) => !s.isPayer)).toBe(true)
    expect(result.payerGetsBackCents).toBe(6666)
  })

  it('gets back the bill total minus own share, which equals everyone else together', () => {
    const result = ok(calculateSplit(even({ subtotal: '123.45', tax: '9.87', tip: '17.5' })))
    const others = result.shares.slice(1).reduce((sum, s) => sum + s.shareCents, 0)
    expect(result.payerGetsBackCents).toBe(result.totalCents - result.shares[0].shareCents)
    expect(result.payerGetsBackCents).toBe(others)
  })

  it('needs at least one person besides the Payer', () => {
    const outcome = invalid(calculateSplit(even({ people: ['Me'] })))
    expect(outcome.problems).toContain(MESSAGES.needAnotherPerson)
  })

  it('needs a name for each person', () => {
    const outcome = invalid(calculateSplit(even({ people: ['Me', '   ', 'Kim'] })))
    expect(outcome.problems).toContain(MESSAGES.personNameEmpty)
  })

  it('needs different names, ignoring spaces and capitals', () => {
    const input = even()
    input.people = [
      { id: 'me', name: 'Me' },
      { id: 'a', name: 'Sam' },
      { id: 'b', name: ' sam ' },
    ]
    expect(invalid(calculateSplit(input)).problems).toContain(MESSAGES.personNameDuplicate)
  })

  it('uses the renamed Payer', () => {
    const result = ok(calculateSplit(even({ people: ['Alex', 'Sam', 'Kim'] })))
    expect(result.shares[0].name).toBe('Alex')
  })

  it('allows 50 people and refuses 51', () => {
    const names = (n: number) => Array.from({ length: n }, (_, i) => (i === 0 ? 'Me' : `Person ${i + 1}`))
    const fifty = ok(calculateSplit(even({ people: names(50) })))
    expect(fifty.shares).toHaveLength(50)
    expect(invalid(calculateSplit(even({ people: names(51) }))).problems).toContain(MESSAGES.tooManyPeople)
  })
})

describe('S-3 items and who had them', () => {
  it('uses the sum of the items as the subtotal and charges each person for their items', () => {
    const result = ok(
      calculateSplit(
        byItem([
          ['Burger', '15.00', ['Sam']],
          ['Pasta', '20.00', ['Kim']],
          ['Salad', '10.00', ['Me']],
        ]),
      ),
    )
    expect(result.subtotalCents).toBe(4500)
    expect(sharesOf(result)).toEqual({ Me: '10.00', Sam: '15.00', Kim: '20.00' })
  })

  it('ignores the even-split subtotal field in items mode', () => {
    const input = byItem([['Burger', '15.00', ['Sam']]])
    input.subtotal = '999'
    expect(ok(calculateSplit(input)).subtotalCents).toBe(1500)
  })

  it('charges 0.00 to a person with no items', () => {
    const result = ok(calculateSplit(byItem([['Burger', '15.00', ['Sam']]])))
    expect(sharesOf(result)).toEqual({ Me: '0.00', Sam: '15.00', Kim: '0.00' })
  })

  it('needs at least one item', () => {
    expect(invalid(calculateSplit(byItem([]))).problems).toContain(MESSAGES.noItems)
  })

  it('rejects an item price of 0 next to that item', () => {
    const outcome = invalid(calculateSplit(byItem([['Water', '0', ['Sam']]])))
    expect(outcome.fieldErrors.itemPrices['item-1']).toBe(MESSAGES.priceZero)
  })

  it('asks for a price when one is empty, with no error next to the field', () => {
    const outcome = invalid(calculateSplit(byItem([['Burger', '', ['Sam']]])))
    expect(outcome.problems).toContain(MESSAGES.itemPriceEmpty)
    expect(outcome.fieldErrors.itemPrices).toEqual({})
  })

  it('applies the S-9 rules to item prices', () => {
    const outcome = invalid(
      calculateSplit(
        byItem([
          ['A', 'abc', ['Sam']],
          ['B', '-5', ['Sam']],
          ['C', '1.234', ['Sam']],
          ['D', '100000.01', ['Sam']],
        ]),
      ),
    )
    expect(outcome.fieldErrors.itemPrices).toEqual({
      'item-1': MESSAGES.notANumber,
      'item-2': MESSAGES.negative,
      'item-3': MESSAGES.tooManyDecimals,
      'item-4': MESSAGES.amountTooLarge,
    })
  })

  it('needs a name for each item', () => {
    expect(invalid(calculateSplit(byItem([['  ', '5.00', ['Sam']]]))).problems).toContain(MESSAGES.itemNameEmpty)
  })

  it('allows two items with the same name', () => {
    const result = ok(
      calculateSplit(
        byItem([
          ['Beer', '6.00', ['Sam']],
          ['Beer', '6.00', ['Kim']],
        ]),
      ),
    )
    expect(sharesOf(result)).toEqual({ Me: '0.00', Sam: '6.00', Kim: '6.00' })
  })

  it('refuses an item subtotal over 100,000.00', () => {
    const outcome = invalid(
      calculateSplit(
        byItem([
          ['A', '60000', ['Sam']],
          ['B', '40000.01', ['Kim']],
        ]),
      ),
    )
    expect(outcome.problems).toContain(MESSAGES.itemSubtotalTooLarge)
  })

  it('allows an item subtotal of exactly 100,000.00', () => {
    const result = ok(
      calculateSplit(
        byItem([
          ['A', '60000', ['Sam']],
          ['B', '40000', ['Kim']],
        ]),
      ),
    )
    expect(result.subtotalCents).toBe(10_000_000)
  })
})

describe('S-4 unassigned items block the result', () => {
  it('lists every unassigned item', () => {
    const outcome = invalid(
      calculateSplit(
        byItem([
          ['Burger', '15.00', ['Sam']],
          ['Wine', '30.00', []],
          ['Dessert', '8.00', []],
        ]),
      ),
    )
    expect(outcome.problems).toContain('Assign these items to at least one person: Wine, Dessert')
  })

  it('treats an item whose only sharer was removed as unassigned', () => {
    const input = byItem([['Steak', '40.00', ['Kim']]])
    input.people = input.people.filter((p) => p.name !== 'Kim')
    expect(invalid(calculateSplit(input)).problems).toContain('Assign these items to at least one person: Steak')
  })

  it('numbers items with the same name so they can be told apart', () => {
    const outcome = invalid(
      calculateSplit(
        byItem([
          ['Burger', '15.00', ['Sam']],
          ['Beer', '6.00', []],
          ['Beer', '6.00', []],
        ]),
      ),
    )
    expect(outcome.problems).toContain('Assign these items to at least one person: Beer (item 2), Beer (item 3)')
  })

  it('has no message when every item is assigned', () => {
    expect(calculateSplit(byItem([['Burger', '15.00', ['Sam']]])).status).toBe('ok')
  })
})

describe('S-5 shared items', () => {
  it('splits a 20.00 pizza three ways as 6.67, 6.67, 6.66', () => {
    const result = ok(calculateSplit(byItem([['Pizza', '20.00', ['Me', 'Sam', 'Kim']]])))
    expect(sharesOf(result)).toEqual({ Me: '6.67', Sam: '6.67', Kim: '6.66' })
  })

  it('splits only between the people who shared it', () => {
    const result = ok(calculateSplit(byItem([['Pizza', '20.00', ['Sam', 'Kim']]])))
    expect(sharesOf(result)).toEqual({ Me: '0.00', Sam: '10.00', Kim: '10.00' })
  })

  it('records how many people shared each item', () => {
    const result = ok(calculateSplit(byItem([['Pizza', '20.00', ['Me', 'Sam', 'Kim']]])))
    const b = result.shares[2].breakdown
    expect(b.kind === 'items' && b.items).toEqual([{ itemId: 'item-1', name: 'Pizza', priceCents: 2000, sharedByCount: 3 }])
  })

  it('counts a person listed twice on one item once', () => {
    const input = byItem([['Pizza', '20.00', ['Sam', 'Sam', 'Kim']]])
    expect(sharesOf(ok(calculateSplit(input)))).toEqual({ Me: '0.00', Sam: '10.00', Kim: '10.00' })
  })
})

describe('S-6 tax and tip by what each person ordered', () => {
  it('shares 8.00 tax and 20% tip in proportion 60:20:20', () => {
    const result = ok(
      calculateSplit(
        byItem(
          [
            ['Steak', '60.00', ['Me']],
            ['Salad', '20.00', ['Sam']],
            ['Soup', '20.00', ['Kim']],
          ],
          { tax: '8.00', tip: '20' },
        ),
      ),
    )
    expect(result.tipCents).toBe(2000)
    expect(result.totalCents).toBe(12800)
    expect(sharesOf(result)).toEqual({ Me: '76.80', Sam: '25.60', Kim: '25.60' })
  })

  it('charges only items when tax and tip are 0', () => {
    const result = ok(
      calculateSplit(
        byItem([
          ['Steak', '60.00', ['Me']],
          ['Salad', '20.00', ['Sam']],
        ]),
      ),
    )
    expect(sharesOf(result)).toEqual({ Me: '60.00', Sam: '20.00', Kim: '0.00' })
  })

  it('shares tax by exact item amounts, not by item amounts after rounding', () => {
    // 0.10 three ways rounds to 0.04 / 0.03 / 0.03. The 10.00 tax must still be
    // shared equally (3.34 / 3.33 / 3.33), not 4:3:3 (4.00 / 3.00 / 3.00).
    const result = ok(calculateSplit(byItem([['Bread', '0.10', ['Me', 'Sam', 'Kim']]], { tax: '10.00' })))
    expect(sharesOf(result)).toEqual({ Me: '3.38', Sam: '3.36', Kim: '3.36' })
  })

  it('charges no tax or tip to a person with no items', () => {
    const result = ok(calculateSplit(byItem([['Steak', '60.00', ['Me', 'Sam']]], { tax: '5.01', tip: '17' })))
    expect(result.shares[2].shareCents).toBe(0)
  })
})

describe('S-7 largest remainder', () => {
  it('gives the leftover tax cent to whoever lost most, even if not first', () => {
    const result = ok(
      calculateSplit(
        byItem(
          [
            ['Item A', '10.00', ['Me']],
            ['Item B', '20.00', ['Sam']],
          ],
          { tax: '1.00' },
        ),
      ),
    )
    expect(sharesOf(result)).toEqual({ Me: '10.33', Sam: '20.67', Kim: '0.00' })
  })

  it('breaks a three-way tie by list order', () => {
    const result = ok(
      calculateSplit(
        byItem(
          [
            ['Item A', '10.00', ['Me']],
            ['Item B', '10.00', ['Sam']],
            ['Item C', '10.00', ['Kim']],
          ],
          { tax: '1.00' },
        ),
      ),
    )
    expect(sharesOf(result)).toEqual({ Me: '10.34', Sam: '10.33', Kim: '10.33' })
  })

  it('stays exact when shared items need a huge common denominator', () => {
    // Shared by 49 and by 50 people: the exact weights need lcm(49, 50) = 2450,
    // and total × weight reaches about 7e17, past Number's safe range. This is why
    // allocate.ts uses BigInt.
    const names = Array.from({ length: 50 }, (_, i) => (i === 0 ? 'Me' : `Person ${i + 1}`))
    const result = ok(
      calculateSplit(
        byItem(
          [
            ['Banquet', '99999.99', names.slice(1)],
            ['Bread', '0.01', names],
          ],
          { people: names, tax: '100000', tip: '100' },
        ),
      ),
    )
    expect(result.totalCents).toBe(30_000_000)
    expect(result.shares.reduce((sum, s) => sum + s.shareCents, 0)).toBe(30_000_000)
    // Me only shares the 0.01 bread, which is a 1/50 cent of the 30,000,000 total.
    expect(result.shares[0].shareCents).toBeLessThanOrEqual(2)
  })

  it('gives the even-split extra cent to the first person', () => {
    const result = ok(calculateSplit(even({ subtotal: '100' })))
    expect(result.shares.map((s) => s.roundingCents)).toEqual([1, 0, 0])
  })
})

describe('S-8 per-person breakdown', () => {
  it('shows the even split as total ÷ people, rounded down', () => {
    const result = ok(calculateSplit(even({ subtotal: '100' })))
    expect(result.shares[1].breakdown).toEqual({ kind: 'even', totalCents: 10000, peopleCount: 3, baseCents: 3333 })
  })

  it('shows items and rounding separately for the pizza example', () => {
    const result = ok(calculateSplit(byItem([['Pizza', '20.00', ['Me', 'Sam', 'Kim']]])))
    const [me, , kim] = result.shares
    expect(me.breakdown).toMatchObject({ kind: 'items', itemsCents: 666, taxAndTipCents: 0 })
    expect(me.roundingCents).toBe(1)
    expect(me.shareCents).toBe(667)
    expect(kim.breakdown).toMatchObject({ kind: 'items', itemsCents: 666, taxAndTipCents: 0 })
    expect(kim.roundingCents).toBe(0)
  })

  it('can give one person a rounding cent from both passes', () => {
    // Pass 1: 10.00 three ways -> Me gets the extra cent (tie).
    // Pass 2: 1.00 tax on 3.34 / 3.33 / 3.33 -> Me has the largest remainder.
    const result = ok(calculateSplit(byItem([['Pizza', '10.00', ['Me', 'Sam', 'Kim']]], { tax: '1.00' })))
    const me = result.shares[0]
    expect(me.roundingCents).toBe(2)
    expect(me.breakdown).toMatchObject({ itemsCents: 333, taxAndTipCents: 33 })
    expect(me.shareCents).toBe(368)
  })

  it('has breakdown lines that add up to the share', () => {
    const result = ok(
      calculateSplit(
        byItem(
          [
            ['Pizza', '23.99', ['Me', 'Sam', 'Kim']],
            ['Wine', '31.00', ['Me', 'Kim']],
            ['Soup', '7.45', ['Sam']],
          ],
          { tax: '5.17', tip: '18.5' },
        ),
      ),
    )
    for (const share of result.shares) {
      if (share.breakdown.kind !== 'items') throw new Error('expected items breakdown')
      expect(share.breakdown.itemsCents + share.breakdown.taxAndTipCents + share.roundingCents).toBe(share.shareCents)
    }
  })
})

describe('S-9 invalid amounts', () => {
  it.each([
    ['abc', MESSAGES.notANumber],
    ['12a', MESSAGES.notANumber],
    ['1e3', MESSAGES.notANumber],
    ['1,000', MESSAGES.notANumber],
    ['$12', MESSAGES.notANumber],
    ['-5', MESSAGES.negative],
    ['12.345', MESSAGES.tooManyDecimals],
    ['100000.01', MESSAGES.amountTooLarge],
    ['1'.repeat(30), MESSAGES.amountTooLarge],
  ])('subtotal %j shows %j and no result', (subtotal, message) => {
    expect(invalid(calculateSplit(even({ subtotal }))).fieldErrors.subtotal).toBe(message)
  })

  it.each([
    ['abc', MESSAGES.notANumber],
    ['-5', MESSAGES.negative],
    ['12.345', MESSAGES.tooManyDecimals],
    ['100000.01', MESSAGES.amountTooLarge],
  ])('tax %j shows %j and no result', (tax, message) => {
    expect(invalid(calculateSplit(even({ tax }))).fieldErrors.tax).toBe(message)
  })

  it('accepts a decimal comma from a comma-decimal keypad, in every amount field', () => {
    const evenResult = ok(calculateSplit(even({ subtotal: '12,50', tax: '1,5', tip: '12,5' })))
    expect([evenResult.subtotalCents, evenResult.taxCents, evenResult.tipBasisPoints]).toEqual([1250, 150, 1250])
    const items = ok(calculateSplit(byItem([['Beer', '6,50', ['Sam']]])))
    expect(items.subtotalCents).toBe(650)
  })

  it('accepts 100000 and spaces around a number', () => {
    expect(ok(calculateSplit(even({ subtotal: '100000' }))).subtotalCents).toBe(10_000_000)
    expect(ok(calculateSplit(even({ subtotal: ' 12.5 ' }))).subtotalCents).toBe(1250)
  })

  it('asks for an empty subtotal or tax in the result area, not next to the field', () => {
    const outcome = invalid(calculateSplit(even({ subtotal: '', tax: '' })))
    expect(outcome.problems).toEqual([MESSAGES.subtotalEmpty, MESSAGES.taxEmpty])
    expect(outcome.fieldErrors.subtotal).toBeUndefined()
    expect(outcome.fieldErrors.tax).toBeUndefined()
  })

  it('accepts a tax of 0', () => {
    expect(ok(calculateSplit(even({ tax: '0' }))).taxCents).toBe(0)
  })

  it('handles the largest bill without losing precision', () => {
    const result = ok(calculateSplit(even({ subtotal: '100000', tax: '100000', tip: '100' })))
    expect(result.totalCents).toBe(30_000_000)
    expect(result.shares.reduce((sum, s) => sum + s.shareCents, 0)).toBe(30_000_000)
  })
})

describe('S-10 tip as a percentage', () => {
  it('works out a 0% tip as 0.00', () => {
    const result = ok(calculateSplit(even({ subtotal: '50', tax: '4', tip: '0' })))
    expect(result.tipCents).toBe(0)
    expect(result.totalCents).toBe(5400)
  })

  it('asks for an empty tip in the result area', () => {
    const outcome = invalid(calculateSplit(even({ tip: '' })))
    expect(outcome.problems).toEqual([MESSAGES.tipEmpty])
    expect(outcome.fieldErrors.tip).toBeUndefined()
  })

  it('rounds half a cent up: 15% of 10.10 is 1.52', () => {
    expect(ok(calculateSplit(even({ subtotal: '10.10', tip: '15' }))).tipCents).toBe(152)
  })

  it('accepts decimals: 12.5% of 40.00 is 5.00', () => {
    const result = ok(calculateSplit(even({ subtotal: '40', tip: '12.5' })))
    expect(result.tipBasisPoints).toBe(1250)
    expect(result.tipCents).toBe(500)
  })

  it('accepts 100% and refuses 100.01%', () => {
    expect(ok(calculateSplit(even({ tip: '100' }))).tipCents).toBe(10000)
    expect(invalid(calculateSplit(even({ tip: '100.01' }))).fieldErrors.tip).toBe(MESSAGES.tipTooLarge)
  })

  it.each([
    ['-10', MESSAGES.negative],
    ['abc', MESSAGES.notANumber],
    ['15.555', MESSAGES.tooManyDecimals],
  ])('tip %j shows %j', (tip, message) => {
    expect(invalid(calculateSplit(even({ tip }))).fieldErrors.tip).toBe(message)
  })

  it('works out the tip on the subtotal only, not on subtotal plus tax', () => {
    const result = ok(calculateSplit(even({ subtotal: '100', tax: '8', tip: '10' })))
    expect(result.tipCents).toBe(1000)
  })

  it('works out the tip on the item subtotal in items mode', () => {
    const result = ok(calculateSplit(byItem([['Steak', '40.00', ['Sam']]], { tip: '12.5' })))
    expect(result.tipCents).toBe(500)
  })
})

describe('S-11 changes after a result or an error', () => {
  // Live updating itself is UI; the module guarantees each input gives its own outcome.
  it('reworks the split for a 4th person', () => {
    const three = ok(calculateSplit(even({ subtotal: '100' })))
    const four = ok(calculateSplit(even({ subtotal: '100', people: ['Me', 'Sam', 'Kim', 'Lee'] })))
    expect(three.shares).toHaveLength(3)
    expect(four.shares.map((s) => s.shareCents)).toEqual([2500, 2500, 2500, 2500])
  })

  it('gives no result once an input becomes invalid, and a result once it is fixed', () => {
    expect(calculateSplit(even({ subtotal: 'abc' })).status).toBe('invalid')
    expect(calculateSplit(even({ subtotal: '100' })).status).toBe('ok')
  })

  it('ignores items in even mode, so leftover item errors do not block it', () => {
    const input = even()
    input.items = [{ id: 'x', name: '', price: 'abc', sharedBy: [] }]
    expect(calculateSplit(input).status).toBe('ok')
  })

  it('ignores a bad even-split subtotal in items mode', () => {
    const input = byItem([['Burger', '15.00', ['Sam']]])
    input.subtotal = 'abc'
    expect(calculateSplit(input).status).toBe('ok')
  })

  it('reports every problem at once', () => {
    const outcome = invalid(calculateSplit(even({ people: ['Me'], subtotal: 'abc', tax: '', tip: '-1' })))
    expect(outcome.problems).toEqual([MESSAGES.needAnotherPerson, MESSAGES.taxEmpty])
    expect(outcome.fieldErrors).toEqual({ subtotal: MESSAGES.notANumber, tip: MESSAGES.negative, itemPrices: {} })
  })
})
