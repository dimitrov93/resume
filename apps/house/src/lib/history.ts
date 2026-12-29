import { CHAINS, CHAIN_IDS, isBasic, type Chain } from './catalog.ts'
import { addDays, daysUntil } from './dates.ts'

/** From this day on the price is this one. */
export type PricePoint = { chain: Chain; day: string; price: number; promo: boolean }
export type PriceDay = { day: string; down: number; up: number }
export type PriceMove = { chain: Chain; key: string; title: string; category: number; price: number; old: number; promo: boolean; diff: number }
/** `key` is the product, or a plain one like "Банани", whose price is `from` some product of a store. */
export type HistoryOf = { key: string | null; from?: string | null }

/** The store and the product behind "Kaufland: Банани на кг"; null for a price that no store gave. */
export function sellerOf(from: string | null | undefined): { chain: Chain; title: string } | null {
  const chain = CHAIN_IDS.find((c) => from?.startsWith(`${CHAINS[c]}: `))
  return chain ? { chain, title: from!.slice(CHAINS[chain].length + 2) } : null
}
/** Whether there may be a history to show. */
export const hasHistory = ({ key, from }: HistoryOf) => (!!key && !isBasic(key)) || !!sellerOf(from)

/** The price on a day, from points in the order of the days. */
export const priceOn = (points: PricePoint[], day: string) => points.findLast((p) => p.day <= day) ?? points[0]

/** What to say about a price over time. `low` and `high` are the last days with the lowest and the highest price. */
export function summaryOf(points: PricePoint[]) {
  const now = points[points.length - 1]
  const pick = (better: (a: number, b: number) => boolean) => points.reduce((best, p) => (best.price === p.price || better(p.price, best.price) ? p : best))
  return { now, low: pick((a, b) => a < b), high: pick((a, b) => a > b), changes: points.length - 1 }
}

/** The days from the first point to `today`, never fewer than 7, so one new price still has a line. */
export function spanOf(points: PricePoint[], today: string) {
  const start = daysUntil(points[0].day, today) > -7 ? addDays(today, -7) : points[0].day
  return { start, days: daysUntil(today, start) }
}

/** The steps of the line in a box `width` by `height`, with room for the ends of the strokes. */
export function stepsOf(points: PricePoint[], today: string, width: number, height: number, pad = 6) {
  const { start, days } = spanOf(points, today)
  const { low, high } = summaryOf(points)
  const x = (day: string) => pad + (Math.max(0, daysUntil(day, start)) / days) * (width - 2 * pad)
  // One price all the time is a line in the middle.
  const y = (price: number) => (low.price === high.price ? height / 2 : pad + ((high.price - price) / (high.price - low.price)) * (height - 2 * pad))
  return points.map((p, i) => ({ ...p, from: x(p.day), to: i + 1 < points.length ? x(points[i + 1].day) : width - pad, y: y(p.price) }))
}
type Step = ReturnType<typeof stepsOf>[number]
export const lineOf = (steps: Step[]) => steps.map((s, i) => `${i ? 'V' : `M${s.from.toFixed(1)} `}${s.y.toFixed(1)}H${s.to.toFixed(1)}`).join('')

/** "-25%" or "+8%"; a small change is not "0%". */
export const showDiff = (diff: number) => `${diff < 0 ? '−' : '+'}${Math.max(1, Math.round(Math.abs(diff) * 100))}%`
