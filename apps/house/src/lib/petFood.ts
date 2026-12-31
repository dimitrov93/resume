import { addDays, daysUntil, todayIso } from './dates.ts'
import type { PetFood } from './types.ts'
import { roundMoney } from './units.ts'

const MONTH = 30.4
/** Less than this between the first and the last purchase says nothing about a month. */
const ENOUGH = 14
/** Only the last year counts: before it the pet was younger, and a year without a record is not one long bag. */
const YEAR = 365
/** More days than this between two purchases: something in between was not written down. */
const LONG = 180

export const costOfFood = (rows: PetFood[]) => roundMoney(rows.reduce((all, r) => all + Number(r.price ?? 0), 0))
export const kilosOf = (rows: PetFood[]) => rows.reduce((all, r) => all + Number(r.kg ?? 0), 0)

/**
 * What the purchases of one pet say, the newest first.
 * `lasts` is for how many days one lasts, `ends` when the last one should run out, `month` what a month costs, `daily` the kilos
 * for a day and `kilo` the middle price of a kilo, or null while it is not known.
 */
export function foodFacts(all: PetFood[], today = todayIso()) {
  const year = addDays(today, -YEAR)
  const rows = all.filter((r) => r.bought_on > year)
  const days = [...new Set(rows.map((r) => r.bought_on))].sort()
  const span = days.length > 1 ? daysUntil(days.at(-1)!, days[0]) : 0
  const lasts = span ? Math.max(1, Math.round(span / (days.length - 1))) : null
  // The newest purchase is still being eaten.
  const eaten = rows.filter((r) => r.bought_on !== days.at(-1))
  const known = span >= ENOUGH
  const priced = rows.filter((r) => r.kg && r.price != null)
  return {
    lasts,
    ends: lasts && addDays(days.at(-1)!, lasts),
    daily: known && eaten.every((r) => r.kg) ? kilosOf(eaten) / span : null,
    kilo: perKilo(kilosOf(priced), costOfFood(priced)),
    month: known && eaten.every((r) => r.price != null) ? roundMoney((costOfFood(eaten) / span) * MONTH) : null,
    year: costOfFood(rows),
  }
}

export const perKilo = (kg: number | null, price: number | null) => (kg && price ? roundMoney(price / kg) : null)

/** For how many days each purchase was enough, by its id: until the next one. The last one and a long time without a record are not in it. */
export function lastedDays(rows: PetFood[]) {
  const days = [...new Set(rows.map((r) => r.bought_on))].sort()
  return new Map(rows.flatMap((r) => {
    const next = days.find((d) => d > r.bought_on)
    const n = next ? daysUntil(next, r.bought_on) : Infinity
    return n <= LONG ? [[r.id, n] as const] : []
  }))
}

/** "360 г", or in kilos for a big eater. */
export const showDaily = (kg: number) => (kg < 1 ? `${kg < 0.05 ? Math.max(1, Math.round(kg * 1000)) : Math.round(kg * 100) * 10} г` : `${kg.toFixed(1).replace('.', ',')} кг`)
