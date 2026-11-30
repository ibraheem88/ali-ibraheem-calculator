// Parsing and formatting of money and percentages.
// Every value is a whole number: amounts in cents, percentages in basis points
// (hundredths of a percent). Floating point is never used for money.

/** Largest amount allowed in any single field, and for the item subtotal: 100,000.00. */
export const MAX_AMOUNT_CENTS = 10_000_000

/** Largest tip: 100%. */
export const MAX_TIP_BASIS_POINTS = 10_000

export type ParseError =
  | 'empty'
  | 'not-a-number'
  | 'negative'
  | 'too-many-decimals'
  | 'too-large'

export type Parsed = { ok: true; value: number } | { ok: false; error: ParseError }

// Digits with an optional decimal point. "12", "12.", "12.5", ".5" all match.
// The "has at least one digit" check is done separately.
const DECIMAL = /^(\d*)(?:\.(\d*))?$/

// "12,50", "12,5" or ",5": a decimal comma followed by 1 or 2 final digits.
// "12,": a trailing comma after digits, like "12.", so typing "12,5" never
// passes through an error. A lone "," is still not a number.
const DECIMAL_COMMA = /^\d*,\d{1,2}$|^\d+,$/

/**
 * Parses text such as "12.50" or "12,50" into hundredths (cents for an amount,
 * basis points for a percentage). Rejects anything that is not plain digits
 * with an optional decimal point (or decimal comma) and at most 2 decimal
 * places, so "1e3", "1,000" and "$12" are errors rather than being guessed at.
 */
function parseHundredths(raw: string, max: number): Parsed {
  const text = raw.trim()
  if (text === '') return { ok: false, error: 'empty' }

  const negative = text.startsWith('-')
  const unsigned = negative ? text.slice(1) : text
  // A phone keypad set to a comma-decimal region types "12,50". A comma counts
  // as the decimal point only when 0, 1 or 2 digits follow it at the end;
  // "1,000" could mean one thousand, so any other comma stays an error.
  const body = DECIMAL_COMMA.test(unsigned) ? unsigned.replace(',', '.') : unsigned
  const match = DECIMAL.exec(body)
  if (!match || !/\d/.test(body)) return { ok: false, error: 'not-a-number' }
  if (negative) return { ok: false, error: 'negative' }

  const whole = match[1]
  const fraction = match[2] ?? ''
  if (fraction.length > 2) return { ok: false, error: 'too-many-decimals' }

  // Reject long inputs by length before converting, so a 30-digit number is
  // "too large" rather than a rounded float. Every limit is below 1,000,000.00,
  // so 6 whole digits is the most that can be valid, and the conversion below
  // stays far inside Number's safe integer range.
  const digits = whole.replace(/^0+/, '')
  if (digits.length > 6) return { ok: false, error: 'too-large' }
  const value = Number(digits || '0') * 100 + Number(fraction.padEnd(2, '0'))
  if (value > max) return { ok: false, error: 'too-large' }
  return { ok: true, value }
}

/** Parses an amount of money into cents. */
export function parseAmount(raw: string): Parsed {
  return parseHundredths(raw, MAX_AMOUNT_CENTS)
}

/** Parses a tip percentage into basis points: "12.5" -> 1250. */
export function parseTipPercent(raw: string): Parsed {
  return parseHundredths(raw, MAX_TIP_BASIS_POINTS)
}

/** Tip in cents for a subtotal and a percentage, rounded to the nearest cent, half a cent up. */
export function tipCents(subtotalCents: number, tipBasisPoints: number): number {
  // subtotal <= 10^7 and basis points <= 10^4, so the product stays far below 2^53.
  return Math.floor((subtotalCents * tipBasisPoints + 5_000) / 10_000)
}

/** 123450 -> "1,234.50". */
export function formatCents(cents: number): string {
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  const whole = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const fraction = String(abs % 100).padStart(2, '0')
  return `${sign}${whole}.${fraction}`
}

/** 1500 -> "15", 1250 -> "12.5", 1205 -> "12.05". */
export function formatPercent(basisPoints: number): string {
  const whole = Math.floor(basisPoints / 100)
  const fraction = basisPoints % 100
  if (fraction === 0) return String(whole)
  return `${whole}.${String(fraction).padStart(2, '0').replace(/0$/, '')}`
}
