import { shortDate, todayIso } from './dates.ts'
import { cap } from './text.ts'

/** A name for a new list: the one that was said, or the day. */
export const nameFor = (named: string | null, today = todayIso()) => cap((named ?? '').trim().replace(/\s+/g, ' ')).slice(0, 40).trim() || `Списък ${shortDate(today, today)}`
export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** The name of the list to make at once, without asking. Null when nobody asked for one, or when it is already there. */
export function listToMake({ make, list }: { make?: boolean; list: string | null }, names: string[]): string | null {
  const named = list?.trim() || null
  if (!make && !named) return null
  const name = nameFor(named)
  return names.some((n) => sameName(n, name)) ? null : name
}
