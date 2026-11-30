// Largest remainder allocation of a whole number of cents.

export interface Allocation {
  /** Each person's exact share, rounded down to the cent. */
  floors: number[]
  /** Leftover cents given to each person: 0 or 1. */
  extras: number[]
}

/**
 * Splits `totalCents` in proportion to `weights` so that the parts add up to
 * exactly `totalCents`.
 *
 * Each exact share (total × weight / sum of weights) is rounded down. The
 * leftover cents go out one at a time to whoever lost the most in rounding.
 * Ties go to the earlier index (higher in the list).
 *
 * The arithmetic is BigInt, because weights for shared items can be large
 * (see calculate.ts). A weight of 0 never receives a leftover cent.
 */
export function allocateLargestRemainder(totalCents: number, weights: bigint[]): Allocation {
  if (!Number.isSafeInteger(totalCents) || totalCents < 0) {
    throw new RangeError(`total must be a non-negative whole number of cents, got ${totalCents}`)
  }
  const weightSum = weights.reduce((sum, w) => {
    if (w < 0n) throw new RangeError('weights must not be negative')
    return sum + w
  }, 0n)
  if (weightSum === 0n) throw new RangeError('at least one weight must be above 0')

  const total = BigInt(totalCents)
  const floors = weights.map((w) => (total * w) / weightSum) // BigInt division rounds down for non-negatives
  const remainders = weights.map((w) => (total * w) % weightSum)
  const leftover = Number(total - floors.reduce((sum, f) => sum + f, 0n))

  const order = weights
    .map((_, index) => index)
    .sort((a, b) => {
      if (remainders[a] !== remainders[b]) return remainders[a] > remainders[b] ? -1 : 1
      return a - b
    })

  const extras = weights.map(() => 0)
  for (let i = 0; i < leftover; i++) extras[order[i]] = 1

  return { floors: floors.map(Number), extras }
}
