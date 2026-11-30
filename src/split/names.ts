/** The people list holds at most this many people, the Payer included. */
export const MAX_PEOPLE = 50

/** Names are compared without surrounding spaces and without regard to capital letters. */
export function nameKey(name: string): string {
  return name.trim().toLowerCase()
}

function lowestFreeName(prefix: string, start: number, existing: string[]): string {
  const taken = new Set(existing.map(nameKey))
  let n = start
  while (taken.has(nameKey(`${prefix} ${n}`))) n++
  return `${prefix} ${n}`
}

/** "Person N" with the lowest N of 2 or more that nobody is called yet. */
export function nextPersonName(existing: string[]): string {
  return lowestFreeName('Person', 2, existing)
}

/** "Item N" with the lowest N of 1 or more that no item is called yet. */
export function nextItemName(existing: string[]): string {
  return lowestFreeName('Item', 1, existing)
}
