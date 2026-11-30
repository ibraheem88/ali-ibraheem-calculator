// Guarantees that must hold for every bill, checked on thousands of random
// bills. The generator is seeded, so a failure is reproducible.
import { describe, expect, it } from 'vitest'
import { type BillInput, type SplitResult, calculateSplit } from './calculate'

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const RUNS = 3000

function cents(rand: () => number, max: number): string {
  const value = Math.floor(rand() * (max + 1))
  return `${Math.floor(value / 100)}.${String(value % 100).padStart(2, '0')}`
}

function randomBill(rand: () => number): BillInput {
  const count = 2 + Math.floor(rand() * 12)
  const people = Array.from({ length: count }, (_, i) => ({ id: `p${i}`, name: `P${i}` }))
  const mode = rand() < 0.5 ? 'even' : 'items'
  const items = Array.from({ length: 1 + Math.floor(rand() * 10) }, (_, i) => {
    const sharedBy = people.filter(() => rand() < 0.35).map((p) => p.id)
    if (sharedBy.length === 0) sharedBy.push(people[Math.floor(rand() * count)].id)
    return { id: `i${i}`, name: `Item ${i}`, price: cents(rand, 9_999) || '1', sharedBy }
  }).map((item) => (item.price === '0.00' ? { ...item, price: '0.01' } : item))
  // Mix small bills (lots of rounding) with very large ones.
  const scale = rand() < 0.2 ? 10_000_000 : 20_000
  return {
    mode,
    people,
    subtotal: cents(rand, scale - 1).replace(/^0\.00$/, '0.01'),
    tax: cents(rand, rand() < 0.3 ? 0 : scale / 10),
    tip: String(Math.floor(rand() * 10_001) / 100),
    items,
  }
}

function check(result: SplitResult, input: BillInput) {
  const sum = result.shares.reduce((total, s) => total + s.shareCents, 0)
  // Shares always add up to exactly the bill total.
  expect(sum).toBe(result.totalCents)
  // The Payer gets back exactly what everyone else owes.
  expect(result.payerGetsBackCents).toBe(sum - result.shares[0].shareCents)

  for (const share of result.shares) {
    expect(Number.isSafeInteger(share.shareCents)).toBe(true)
    expect(share.shareCents).toBeGreaterThanOrEqual(0)
    const b = share.breakdown
    // Breakdown lines add up to the share.
    const lines = b.kind === 'even' ? b.baseCents : b.itemsCents + b.taxAndTipCents
    expect(lines + share.roundingCents).toBe(share.shareCents)
  }

  if (input.mode === 'even') {
    const all = result.shares.map((s) => s.shareCents)
    expect(Math.max(...all) - Math.min(...all)).toBeLessThanOrEqual(1)
  } else {
    // Each share is within 2 cents of the exact share (one cent per rounding pass),
    // and someone with no items pays nothing.
    for (const share of result.shares) {
      const mine = input.items.filter((item) => item.sharedBy.includes(share.personId))
      const exactItems = mine.reduce((total, item) => total + Math.round(Number(item.price) * 100) / item.sharedBy.length, 0)
      const exact = (exactItems * result.totalCents) / result.subtotalCents
      expect(Math.abs(share.shareCents - exact)).toBeLessThan(2 + 1e-6)
      if (mine.length === 0) expect(share.shareCents).toBe(0)
    }
  }
}

describe('properties of every result', () => {
  it(`hold for ${RUNS} random bills`, () => {
    const rand = mulberry32(20261130)
    let checked = 0
    for (let i = 0; i < RUNS; i++) {
      const input = randomBill(rand)
      const outcome = calculateSplit(input)
      if (outcome.status !== 'ok') continue // e.g. an item subtotal over the limit
      check(outcome.result, input)
      checked++
    }
    // Make sure the generator is not producing mostly invalid bills.
    expect(checked).toBeGreaterThan(RUNS * 0.9)
  })
})
