import { describe, expect, it } from 'vitest'
import { formatCents, formatPercent, parseAmount, parseTipPercent, tipCents } from './money'

describe('parseAmount (S-9)', () => {
  it.each([
    ['12', 1200],
    ['12.5', 1250],
    ['12.50', 1250],
    ['.5', 50],
    ['12.', 1200],
    [' 12.5 ', 1250],
    ['0', 0],
    ['0.01', 1],
    ['100000', 10_000_000],
    ['100000.00', 10_000_000],
    ['007.10', 710],
  ])('accepts %j as %i cents', (raw, cents) => {
    expect(parseAmount(raw)).toEqual({ ok: true, value: cents })
  })

  // A phone keypad set to a comma-decimal region types "12,50".
  it.each([
    ['12,50', 1250],
    // Typing "12,5" passes through "12,"; accepted like "12." so there is no error flash.
    ['12,', 1200],
    ['12,5', 1250],
    [',5', 50],
    ['0,01', 1],
    [' 12,50 ', 1250],
    ['100000,00', 10_000_000],
  ])('accepts a decimal comma: %j as %i cents', (raw, cents) => {
    expect(parseAmount(raw)).toEqual({ ok: true, value: cents })
  })

  // A comma followed by 3 digits could be a thousands separator, so it is ambiguous.
  it.each(['1,000', '12,345', '1,000.50', '1,000,000', '1,000,', ',', '1,2,3', '12.5,0', '12,5.0', '12,,'])(
    'rejects %j: a comma only counts as the decimal point before 0 to 2 final digits',
    (raw) => {
      expect(parseAmount(raw)).toEqual({ ok: false, error: 'not-a-number' })
    },
  )

  it('reports a negative comma amount as negative', () => {
    expect(parseAmount('-12,50')).toEqual({ ok: false, error: 'negative' })
  })

  it('reports a decimal comma over the limit as too large', () => {
    expect(parseAmount('100000,01')).toEqual({ ok: false, error: 'too-large' })
  })

  it.each(['abc', '12a', '1e3', '1,000', '$12', '.', '1.2.3', '- 5', '--5', '+5', 'Infinity', 'NaN', '١٢'])(
    'rejects %j as not a number',
    (raw) => {
      expect(parseAmount(raw)).toEqual({ ok: false, error: 'not-a-number' })
    },
  )

  it.each(['-5', '-0.01', '-0'])('rejects %j as negative', (raw) => {
    expect(parseAmount(raw)).toEqual({ ok: false, error: 'negative' })
  })

  it('rejects more than 2 decimal places', () => {
    expect(parseAmount('12.345')).toEqual({ ok: false, error: 'too-many-decimals' })
  })

  it.each(['100000.01', '999999999', '1'.repeat(30), '1'.repeat(30) + '.99'])('rejects %j as too large', (raw) => {
    expect(parseAmount(raw)).toEqual({ ok: false, error: 'too-large' })
  })

  it.each(['', '   '])('reports %j as empty', (raw) => {
    expect(parseAmount(raw)).toEqual({ ok: false, error: 'empty' })
  })
})

describe('parseTipPercent (S-10)', () => {
  it.each([
    ['0', 0],
    ['15', 1500],
    ['12.5', 1250],
    ['12.05', 1205],
    ['100', 10_000],
    ['12,5', 1250],
    ['12,05', 1205],
  ])('accepts %j as %i basis points', (raw, bp) => {
    expect(parseTipPercent(raw)).toEqual({ ok: true, value: bp })
  })

  it('rejects over 100%', () => {
    expect(parseTipPercent('100.01')).toEqual({ ok: false, error: 'too-large' })
  })

  it('uses the same rules as amounts for other errors', () => {
    expect(parseTipPercent('-10')).toEqual({ ok: false, error: 'negative' })
    expect(parseTipPercent('abc')).toEqual({ ok: false, error: 'not-a-number' })
    expect(parseTipPercent('15.555')).toEqual({ ok: false, error: 'too-many-decimals' })
    expect(parseTipPercent('')).toEqual({ ok: false, error: 'empty' })
  })
})

describe('tipCents (S-10)', () => {
  it('works out a whole-cent tip', () => {
    expect(tipCents(8000, 1500)).toBe(1200)
    expect(tipCents(4000, 1250)).toBe(500)
  })

  it('rounds half a cent up: 15% of 10.10 is 1.515, so 1.52', () => {
    expect(tipCents(1010, 1500)).toBe(152)
  })

  it('rounds below half down: 15% of 10.03 is 1.5045, so 1.50', () => {
    expect(tipCents(1003, 1500)).toBe(150)
  })

  it('is 0 for a 0% tip', () => {
    expect(tipCents(5000, 0)).toBe(0)
  })

  it('handles the largest inputs exactly: 100% of 100,000.00', () => {
    expect(tipCents(10_000_000, 10_000)).toBe(10_000_000)
  })
})

describe('formatCents', () => {
  it.each([
    [0, '0.00'],
    [1, '0.01'],
    [1250, '12.50'],
    [123450, '1,234.50'],
    [10_000_000, '100,000.00'],
    [30_000_000, '300,000.00'],
  ])('formats %i as %s', (cents, text) => {
    expect(formatCents(cents)).toBe(text)
  })
})

describe('formatPercent', () => {
  it.each([
    [0, '0'],
    [1500, '15'],
    [1250, '12.5'],
    [1205, '12.05'],
    [5, '0.05'],
    [10_000, '100'],
  ])('formats %i basis points as %s', (bp, text) => {
    expect(formatPercent(bp)).toBe(text)
  })
})
