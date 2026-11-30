import { describe, expect, it } from 'vitest'
import { nextItemName, nextPersonName } from './names'

describe('nextPersonName (S-2)', () => {
  it('starts at Person 2, because the Payer is first', () => {
    expect(nextPersonName(['Me'])).toBe('Person 2')
  })

  it('reuses the lowest free number after a removal', () => {
    expect(nextPersonName(['Me', 'Person 3'])).toBe('Person 2')
  })

  it('skips numbers already used, ignoring case and spaces', () => {
    expect(nextPersonName(['Me', ' person 2 ', 'Person 3'])).toBe('Person 4')
  })
})

describe('nextItemName (S-3)', () => {
  it('starts at Item 1', () => {
    expect(nextItemName([])).toBe('Item 1')
    expect(nextItemName(['Item 1'])).toBe('Item 2')
  })

  it('ignores items with other names', () => {
    expect(nextItemName(['Pizza', 'Beer'])).toBe('Item 1')
  })
})
