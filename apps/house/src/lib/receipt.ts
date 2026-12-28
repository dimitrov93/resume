import { daysUntil, isDate, todayIso } from './dates.ts'
import { fromReceipt } from './source.ts'
import { cap } from './text.ts'
import type { Aisle, Trip } from './types'
import { UNITS, roundAmount, roundMoney, type Unit } from './units.ts'

/** What the `read-receipt` function answers. */
export type Reading = {
  is_receipt: boolean
  store: string | null
  date: string | null
  time: string | null
  currency: 'EUR' | 'BGN'
  items: { name: string; amount: number; unit: Unit; cost: number | null; aisle: Aisle }[]
  total: number | null
}
/** One row of a receipt; `cost` is for the whole row. */
export type Line = { id: string; name: string; amount: number; unit: Unit; cost: number | null; aisle: Aisle }
export type Receipt = { store: string; date: string; time: string; /** False = today is only a guess. */ dated: boolean; lines: Line[]; total: number | null }

export const MAX_PHOTOS = 4
const LEVA_IN_EURO = 1.95583
const NOON = '12:00'

/** Makes a reading safe to show and save: euro only, a real date, no empty rows. */
export function toReceipt(r: Reading, today = todayIso()): Receipt {
  const dated = r.date !== null && isDate(r.date) && daysUntil(r.date, today) <= 0
  // From 2026 on only the total is printed in leva too, so the rows are in euro whatever the answer says.
  const leva = r.currency === 'BGN' && (dated ? r.date! : today) < '2026'
  const money = (n: number | null) => (n === null || !Number.isFinite(n) || n < 0 ? null : roundMoney(leva ? n / LEVA_IN_EURO : n))
  return {
    store: (r.store ?? '').trim().slice(0, 40),
    date: dated ? r.date! : today,
    time: dated && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time ?? '') ? r.time! : NOON,
    dated,
    lines: r.items
      // A discount that was read as a product.
      .filter((i) => i.name.trim() && !(i.cost !== null && i.cost < 0))
      .map((i) => ({
        id: crypto.randomUUID(),
        name: cap(i.name.trim()).slice(0, 120),
        amount: i.amount > 0 && i.amount < 100000 ? Math.max(0.001, roundAmount(i.amount)) : 1,
        unit: i.unit,
        cost: money(i.cost),
        aisle: i.aisle,
      })),
    total: money(r.currency === 'BGN' && !leva && r.total !== null ? r.total / LEVA_IN_EURO : r.total),
  }
}

export const sumOf = (lines: Line[]) => roundMoney(lines.reduce((sum, l) => sum + (l.cost ?? 0), 0))
/** How much the rows are above (+) or below (-) the total. */
export const gapOf = (lines: Line[], total: number | null) => (total === null ? 0 : roundMoney(sumOf(lines) - total))

/** The hours are local. */
export const boughtAt = (r: Pick<Receipt, 'date' | 'time'>) => new Date(`${r.date}T${r.time}:00`).toISOString()

/** The rows as bought products of a finished shopping. */
export function toItems(r: Receipt, trip: string) {
  const at = boughtAt(r)
  const now = Date.now()
  return r.lines.map(({ id, name, amount, unit, cost, aisle }, i) => ({
    id, name, amount, unit, aisle,
    price: cost === null ? null : roundMoney(cost / (amount * UNITS[unit].factor)),
    price_from: cost === null ? null : fromReceipt(r.store),
    paid: cost,
    in_cart: true,
    bought_at: at,
    trip_id: trip,
    // They are listed by this, so it keeps the order of the receipt.
    created_at: new Date(now + i).toISOString(),
  }))
}

const near = (t: Trip, date: string) => Math.abs(daysUntil(t.finished_at, date)) <= 1
/** Shopping finished from a list around that day: the receipt may be for the same one. */
export const sameShopping = (trips: Trip[], date: string) => trips.filter((t) => !t.receipt.length && near(t, date))
/** The receipt is probably saved already. */
export const savedBefore = (trips: Trip[], r: Receipt) => trips.some((t) => t.receipt.length > 0 && r.total !== null && t.total === r.total && t.finished_at.slice(0, 16) === boughtAt(r).slice(0, 16))
