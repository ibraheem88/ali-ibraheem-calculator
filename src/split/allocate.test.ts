import { describe, expect, it } from 'vitest'
import { allocateLargestRemainder } from './allocate'

const shares = (total: number, weights: number[]) => {
  const { floors, extras } = allocateLargestRemainder(total, weights.map(BigInt))
  return floors.map((f, i) => f + extras[i])
}

describe('allocateLargestRemainder', () => {
  it('splits 100.00 three ways as 33.34 + 33.33 + 33.33', () => {
    expect(shares(10000, [1, 1, 1])).toEqual([3334, 3333, 3333])
  })

  it('gives tied leftover cents to the earliest in the list', () => {
    expect(shares(2000, [1, 1, 1])).toEqual([667, 667, 666])
  })

  it('gives the leftover cent to whoever lost most, not just the first', () => {
    // 1.00 in proportion 1:2 -> 0.333.. and 0.666..; the second loses more.
    expect(shares(100, [1, 2])).toEqual([33, 67])
  })

  it('never gives a cent to a zero weight', () => {
    expect(shares(100, [0, 1, 1, 1])).toEqual([0, 34, 33, 33])
  })

  it('handles a total of 0', () => {
    expect(shares(0, [1, 2, 3])).toEqual([0, 0, 0])
  })

  it('handles one cent among many people', () => {
    expect(shares(1, [1, 1, 1])).toEqual([1, 0, 0])
  })

  it('reports floors and extras separately', () => {
    expect(allocateLargestRemainder(10000, [1n, 1n, 1n])).toEqual({ floors: [3333, 3333, 3333], extras: [1, 0, 0] })
  })

  it('works with very large weights without losing precision', () => {
    const big = 10n ** 30n
    const { floors, extras } = allocateLargestRemainder(10000, [big, big, big])
    expect(floors.map((f, i) => f + extras[i])).toEqual([3334, 3333, 3333])
  })

  it('rejects weights that are all zero', () => {
    expect(() => allocateLargestRemainder(100, [0n, 0n])).toThrow(RangeError)
  })

  it('rejects a negative or fractional total', () => {
    expect(() => allocateLargestRemainder(-1, [1n])).toThrow(RangeError)
    expect(() => allocateLargestRemainder(1.5, [1n])).toThrow(RangeError)
  })
})
