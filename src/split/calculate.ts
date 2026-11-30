// Works out who owes what. Takes the raw text the user typed, validates it,
// and either returns a result or every problem that stops one.
// Story references (S-n) are to docs/user-stories.md.

import { allocateLargestRemainder } from './allocate'
import { MAX_PEOPLE, nameKey } from './names'
import {
  MAX_AMOUNT_CENTS,
  type ParseError,
  parseAmount,
  parseTipPercent,
  tipCents as computeTipCents,
} from './money'

// ---------- Input ----------

export type SplitMode = 'even' | 'items'

export interface PersonInput {
  id: string
  name: string
}

export interface ItemInput {
  id: string
  name: string
  /** Price as typed. */
  price: string
  /** Ids of the people who shared the item. */
  sharedBy: string[]
}

export interface BillInput {
  mode: SplitMode
  /** The first person is the Payer. */
  people: PersonInput[]
  /** Used only in even mode. */
  subtotal: string
  tax: string
  /** Tip percentage as typed, e.g. "15" or "12.5". */
  tip: string
  /** Used only in items mode. */
  items: ItemInput[]
}

// ---------- Output ----------

export interface FieldErrors {
  subtotal?: string
  tax?: string
  tip?: string
  /** Keyed by item id. */
  itemPrices: Record<string, string>
}

export interface InvalidOutcome {
  status: 'invalid'
  /** Errors shown next to a field. */
  fieldErrors: FieldErrors
  /** Messages shown in the result area: missing inputs and list-level problems. */
  problems: string[]
}

export interface BreakdownItem {
  itemId: string
  name: string
  priceCents: number
  /** How many people shared the item. 1 means not shared. */
  sharedByCount: number
}

export type Breakdown =
  | {
      kind: 'even'
      totalCents: number
      peopleCount: number
      /** Bill total ÷ people, rounded down. */
      baseCents: number
    }
  | {
      kind: 'items'
      items: BreakdownItem[]
      /** This person's share of the item subtotal, rounded down. */
      itemsCents: number
      /** This person's share of tax and tip, rounded down. */
      taxAndTipCents: number
    }

export interface PersonShare {
  personId: string
  name: string
  isPayer: boolean
  shareCents: number
  /** Leftover cents this person received from the largest remainder rule. */
  roundingCents: number
  breakdown: Breakdown
}

export interface SplitResult {
  mode: SplitMode
  subtotalCents: number
  taxCents: number
  tipBasisPoints: number
  tipCents: number
  totalCents: number
  /** In list order; the first is the Payer. */
  shares: PersonShare[]
  /** Bill total minus the Payer's own share. Equals the sum of everyone else's shares. */
  payerGetsBackCents: number
}

export type SplitOutcome = { status: 'ok'; result: SplitResult } | InvalidOutcome

// ---------- Messages (wording is fixed by the acceptance criteria) ----------

export const MESSAGES = {
  needAnotherPerson: 'Add at least one more person to split the bill',
  tooManyPeople: `No more than ${MAX_PEOPLE} people`,
  personNameEmpty: 'Enter a name for each person',
  personNameDuplicate: 'Each person needs a different name',
  subtotalEmpty: 'Enter the subtotal',
  subtotalZero: 'Subtotal must be more than 0.00',
  taxEmpty: 'Enter the tax (0 if there is none)',
  tipEmpty: 'Enter the tip (0 if there is none)',
  noItems: 'Add at least one item',
  itemNameEmpty: 'Enter a name for each item',
  itemPriceEmpty: 'Enter a price for each item',
  priceZero: 'Price must be more than 0.00',
  unassigned: 'Assign these items to at least one person: ',
  itemSubtotalTooLarge: "The subtotal can't be more than 100,000.00",
  notANumber: 'Enter a number, like 12.50',
  negative: "Amounts can't be negative",
  tooManyDecimals: 'Use at most 2 decimal places',
  amountTooLarge: "Amounts can't be more than 100,000.00",
  tipTooLarge: "Tip can't be more than 100%",
} as const

function parseErrorMessage(error: Exclude<ParseError, 'empty'>, field: 'amount' | 'tip'): string {
  switch (error) {
    case 'not-a-number':
      return MESSAGES.notANumber
    case 'negative':
      return MESSAGES.negative
    case 'too-many-decimals':
      return MESSAGES.tooManyDecimals
    case 'too-large':
      return field === 'tip' ? MESSAGES.tipTooLarge : MESSAGES.amountTooLarge
  }
}

// ---------- Calculation ----------

function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b]
  return a
}

/**
 * Works out the split, or explains what is stopping it.
 * Only the inputs of the current mode are read: in items mode the even-split
 * subtotal is ignored, and in even mode the items are ignored (S-11).
 */
export function calculateSplit(input: BillInput): SplitOutcome {
  const fieldErrors: FieldErrors = { itemPrices: {} }
  const problems: string[] = []

  // People (S-2)
  const people = input.people.map((p) => ({ id: p.id, name: p.name.trim() }))
  if (people.length < 2) problems.push(MESSAGES.needAnotherPerson)
  if (people.length > MAX_PEOPLE) problems.push(MESSAGES.tooManyPeople)
  if (people.some((p) => p.name === '')) {
    problems.push(MESSAGES.personNameEmpty)
  } else if (new Set(people.map((p) => nameKey(p.name))).size !== people.length) {
    problems.push(MESSAGES.personNameDuplicate)
  }

  // Subtotal: typed in even mode (S-1), the sum of the items in items mode (S-3)
  let subtotalCents: number | null = null
  let items: { id: string; name: string; priceCents: number; sharedBy: string[] }[] = []

  if (input.mode === 'even') {
    const parsed = parseAmount(input.subtotal)
    if (parsed.ok) {
      if (parsed.value === 0) fieldErrors.subtotal = MESSAGES.subtotalZero
      else subtotalCents = parsed.value
    } else if (parsed.error === 'empty') {
      problems.push(MESSAGES.subtotalEmpty)
    } else {
      fieldErrors.subtotal = parseErrorMessage(parsed.error, 'amount')
    }
  } else {
    const result = validateItems(input.items, people, fieldErrors, problems)
    if (result) {
      items = result
      const sum = items.reduce((total, item) => total + item.priceCents, 0)
      if (sum > MAX_AMOUNT_CENTS) problems.push(MESSAGES.itemSubtotalTooLarge)
      else subtotalCents = sum
    }
  }

  // Tax (S-9)
  let taxCents: number | null = null
  const tax = parseAmount(input.tax)
  if (tax.ok) taxCents = tax.value
  else if (tax.error === 'empty') problems.push(MESSAGES.taxEmpty)
  else fieldErrors.tax = parseErrorMessage(tax.error, 'amount')

  // Tip (S-10)
  let tipBasisPoints: number | null = null
  const tip = parseTipPercent(input.tip)
  if (tip.ok) tipBasisPoints = tip.value
  else if (tip.error === 'empty') problems.push(MESSAGES.tipEmpty)
  else fieldErrors.tip = parseErrorMessage(tip.error, 'tip')

  const hasFieldErrors =
    fieldErrors.subtotal !== undefined ||
    fieldErrors.tax !== undefined ||
    fieldErrors.tip !== undefined ||
    Object.keys(fieldErrors.itemPrices).length > 0

  if (
    problems.length > 0 ||
    hasFieldErrors ||
    subtotalCents === null ||
    taxCents === null ||
    tipBasisPoints === null
  ) {
    return { status: 'invalid', fieldErrors, problems }
  }

  const tipAmountCents = computeTipCents(subtotalCents, tipBasisPoints)
  const totalCents = subtotalCents + taxCents + tipAmountCents

  const shares =
    input.mode === 'even'
      ? evenShares(people, totalCents)
      : itemShares(people, items, subtotalCents, taxCents + tipAmountCents)

  return {
    status: 'ok',
    result: {
      mode: input.mode,
      subtotalCents,
      taxCents,
      tipBasisPoints,
      tipCents: tipAmountCents,
      totalCents,
      shares,
      payerGetsBackCents: totalCents - shares[0].shareCents,
    },
  }
}

/** Validates items mode (S-3, S-4). Returns the parsed items, or null if any problem was found. */
function validateItems(
  rawItems: ItemInput[],
  people: { id: string }[],
  fieldErrors: FieldErrors,
  problems: string[],
): { id: string; name: string; priceCents: number; sharedBy: string[] }[] | null {
  if (rawItems.length === 0) {
    problems.push(MESSAGES.noItems)
    return null
  }

  const before = problems.length
  const personIds = new Set(people.map((p) => p.id))
  const items = rawItems.map((item) => ({
    id: item.id,
    name: item.name.trim(),
    // Ignore ids of people who were removed, and duplicates.
    sharedBy: [...new Set(item.sharedBy)].filter((id) => personIds.has(id)),
  }))

  if (items.some((item) => item.name === '')) problems.push(MESSAGES.itemNameEmpty)

  let anyPriceEmpty = false
  const prices: number[] = []
  rawItems.forEach((item) => {
    const parsed = parseAmount(item.price)
    if (parsed.ok) {
      if (parsed.value === 0) fieldErrors.itemPrices[item.id] = MESSAGES.priceZero
      prices.push(parsed.value)
    } else if (parsed.error === 'empty') {
      anyPriceEmpty = true
    } else {
      fieldErrors.itemPrices[item.id] = parseErrorMessage(parsed.error, 'amount')
    }
  })
  if (anyPriceEmpty) problems.push(MESSAGES.itemPriceEmpty)

  // Unassigned items, named so that duplicates can be told apart (S-4).
  const nameCounts = new Map<string, number>()
  for (const item of items) nameCounts.set(nameKey(item.name), (nameCounts.get(nameKey(item.name)) ?? 0) + 1)
  const unassigned = items
    .map((item, index) => ({ item, number: index + 1 }))
    .filter(({ item }) => item.sharedBy.length === 0)
    .map(({ item, number }) => {
      if (item.name === '') return `item ${number}`
      return (nameCounts.get(nameKey(item.name)) ?? 0) > 1 ? `${item.name} (item ${number})` : item.name
    })
  if (unassigned.length > 0) problems.push(MESSAGES.unassigned + unassigned.join(', '))

  if (problems.length > before || Object.keys(fieldErrors.itemPrices).length > 0) return null
  return items.map((item, index) => ({ ...item, priceCents: prices[index] }))
}

/** Even split (S-1): the bill total is shared by equal weights in one rounding pass. */
function evenShares(people: { id: string; name: string }[], totalCents: number): PersonShare[] {
  const { floors, extras } = allocateLargestRemainder(
    totalCents,
    people.map(() => 1n),
  )
  return people.map((person, i) => ({
    personId: person.id,
    name: person.name,
    isPayer: i === 0,
    shareCents: floors[i] + extras[i],
    roundingCents: extras[i],
    breakdown: { kind: 'even', totalCents, peopleCount: people.length, baseCents: floors[i] },
  }))
}

/**
 * Split by item (S-3, S-5, S-6). Two rounding passes:
 *  1. The item subtotal is shared by each person's exact item amount, where a
 *     shared item counts as price ÷ number of sharers.
 *  2. Tax and tip are shared by the same exact item amounts.
 *
 * Pass 2 deliberately uses the exact amounts, not the rounded result of pass 1.
 * Otherwise pass 1's rounding error is multiplied by (tax + tip) ÷ subtotal:
 * a 0.10 item shared by 3 rounds to 0.04 / 0.03 / 0.03, and 10.00 of tax would
 * then be split 4:3:3 instead of equally. With exact weights each pass is off
 * by less than a cent, so every share is within 2 cents of exact.
 */
function itemShares(
  people: { id: string; name: string }[],
  items: { id: string; name: string; priceCents: number; sharedBy: string[] }[],
  subtotalCents: number,
  taxAndTipCents: number,
): PersonShare[] {
  // Exact item amounts as whole numbers: multiply every portion by the least
  // common multiple of the sharer counts, so price ÷ sharers is never a fraction.
  const lcm = items.reduce((acc, item) => {
    const n = BigInt(item.sharedBy.length)
    return (acc * n) / gcd(acc, n)
  }, 1n)

  const index = new Map(people.map((p, i) => [p.id, i]))
  const weights = people.map(() => 0n)
  for (const item of items) {
    const portion = (BigInt(item.priceCents) * lcm) / BigInt(item.sharedBy.length) // exact
    for (const id of item.sharedBy) weights[index.get(id)!] += portion
  }

  const pass1 = allocateLargestRemainder(subtotalCents, weights)
  const itemCents = pass1.floors.map((f, i) => f + pass1.extras[i])
  const pass2 = allocateLargestRemainder(taxAndTipCents, weights)

  return people.map((person, i) => ({
    personId: person.id,
    name: person.name,
    isPayer: i === 0,
    shareCents: itemCents[i] + pass2.floors[i] + pass2.extras[i],
    roundingCents: pass1.extras[i] + pass2.extras[i],
    breakdown: {
      kind: 'items',
      items: items
        .filter((item) => item.sharedBy.includes(person.id))
        .map((item) => ({
          itemId: item.id,
          name: item.name,
          priceCents: item.priceCents,
          sharedByCount: item.sharedBy.length,
        })),
      itemsCents: pass1.floors[i],
      taxAndTipCents: pass2.floors[i],
    },
  }))
}
