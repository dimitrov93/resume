import { addDays, daysUntil, todayIso } from './dates.ts'
import type { PetFood } from './types.ts'
import { roundMoney } from './units.ts'

const MONTH = 30.4
/** Less than this between the first and the last purchase says nothing about a month. */
const ENOUGH = 14
/** Only the last year counts: before it the pet was younger, and a year without a record is not one long bag. */
const YEAR = 365

/**
 * What the purchases of one pet say, the newest first.
 * `lasts` is for how many days one lasts, `ends` when the last one should run out and `month` what a month costs, or null while it is not known.
 */
export function foodFacts(all: PetFood[], today = todayIso()) {
  const year = addDays(today, -YEAR)
  const rows = all.filter((r) => r.bought_on > year)
  const days = [...new Set(rows.map((r) => r.bought_on))].sort()
  const span = days.length > 1 ? daysUntil(days.at(-1)!, days[0]) : 0
  const lasts = span ? Math.max(1, Math.round(span / (days.length - 1))) : null
  // The newest purchase is still being eaten.
  const eaten = rows.filter((r) => r.bought_on !== days.at(-1))
  const sum = (list: PetFood[]) => roundMoney(list.reduce((all, r) => all + Number(r.price ?? 0), 0))
  return {
    lasts,
    ends: lasts && addDays(days.at(-1)!, lasts),
    month: span >= ENOUGH && eaten.every((r) => r.price != null) ? roundMoney((sum(eaten) / span) * MONTH) : null,
    year: sum(rows),
  }
}

export const perKilo = (kg: number | null, price: number | null) => (kg && price ? roundMoney(price / kg) : null)
