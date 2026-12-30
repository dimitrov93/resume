import type { IconName } from '@/components/Icon'
import type { Bill } from './types.ts'

/** All subscriptions together, as one bill. */
export const SUBS = 'Абонаменти'
export const billOf = (b: Bill) => (b.subscription ? SUBS : b.name)

const LEAF = 'bg-leaf-tint text-leaf-ink'
const SKY = 'bg-sky-tint text-sky-ink'
const HONEY = 'bg-honey-tint text-honey-ink'
const CORAL = 'bg-coral-tint text-coral-ink'
const MIST = 'bg-mist text-pine'
const LOOKS: [RegExp, IconName, string][] = [
  [/^ток/i, 'bolt', HONEY],
  [/^вода/i, 'drop', SKY],
  [/^интернет/i, 'wifi', SKY],
  [/^телефон/i, 'phone', LEAF],
  [/^сот/i, 'shield', LEAF],
  [/пелети|отопление|парно|дърва|газ/i, 'flame', CORAL],
  [/^кафе/i, 'cup', HONEY],
  [/кредит|данък/i, 'bank', MIST],
  [/компютър/i, 'laptop', MIST],
  [/^абонамент/i, 'play', CORAL],
]
export function billLook(name: string): { icon: IconName; tint: string } {
  const [, icon, tint] = LOOKS.find(([is]) => is.test(name)) ?? [null, 'receipt', MIST]
  return { icon, tint }
}

const NAMES = ['Януари', 'Февруари', 'Март', 'Април', 'Май', 'Юни', 'Юли', 'Август', 'Септември', 'Октомври', 'Ноември', 'Декември']
const SHORT = ['яну', 'фев', 'март', 'апр', 'май', 'юни', 'юли', 'авг', 'септ', 'окт', 'ное', 'дек']
const at = (month: string) => Number(month.slice(5, 7)) - 1
/** "Октомври 2026" */
export const monthTitle = (month: string) => `${NAMES[at(month)]} ${month.slice(0, 4)}`
export const monthWord = (month: string) => NAMES[at(month)].toLowerCase()
export const monthShort = (month: string) => SHORT[at(month)]

export type Period = { from: string; to: string }
export const oneMonth = (month: string): Period => ({ from: month, to: month })
export const wholeYear = (year: string): Period => ({ from: `${year}-01-01`, to: `${year}-12-01` })
export const isIn = (p: Period, month: string) => month >= p.from && month <= p.to
export const isYear = (p: Period) => p.from.endsWith('-01-01') && p.to === `${p.from.slice(0, 4)}-12-01`
/** "Октомври 2026", "2026 година" or "юни 2025 – окт 2026" */
export function periodTitle(p: Period) {
  if (p.from === p.to) return monthTitle(p.from)
  if (isYear(p)) return `${p.from.slice(0, 4)} година`
  const [from, to] = [p.from, p.to].map((m) => `${monthShort(m)} ${m.slice(0, 4)}`)
  return `${from.endsWith(to.slice(-4)) ? monthShort(p.from) : from} – ${to}`
}
/** The month so many months after this one. */
export function addMonths(month: string, n: number) {
  const all = Number(month.slice(0, 4)) * 12 + at(month) + n
  return `${Math.floor(all / 12)}-${String((all % 12) + 1).padStart(2, '0')}-01`
}
/** Every month from the first bill to now, also those without one. */
export function monthsOf(bills: Bill[], today: string) {
  const known = [...bills.map((b) => b.month), `${today.slice(0, 7)}-01`].sort()
  const months = [known[0]]
  while (months[months.length - 1] < known[known.length - 1]) months.push(addMonths(months[months.length - 1], 1))
  return months
}

export const sumOf = (bills: Bill[]) => Math.round(bills.reduce((sum, b) => sum + b.amount * 100, 0)) / 100
/** The bills with these names, the biggest first. */
export function groupBills(bills: Bill[], nameOf: (b: Bill) => string) {
  const groups = new Map<string, Bill[]>()
  for (const b of bills) groups.set(nameOf(b), [...(groups.get(nameOf(b)) ?? []), b])
  return [...groups].map(([name, rows]) => ({ name, rows, sum: sumOf(rows) })).sort((a, b) => b.sum - a.sum)
}

/** What comes almost every month but is not in yet. Only this month and the one before can still be waiting. */
export function missingIn(bills: Bill[], month: string, today: string) {
  if (month < addMonths(today, -1) || month > today) return []
  const paid = (m: string) => new Set(bills.filter((b) => b.month === m).map(billOf))
  const before = [1, 2, 3, 4].map((n) => paid(addMonths(month, -n))).filter((names) => names.size)
  const often = before.length < 3 ? 1 : Math.ceil(before.length * 0.6)
  const here = paid(month)
  return [...new Set(before.flatMap((names) => [...names]))].filter((n) => !here.has(n) && before.filter((names) => names.has(n)).length >= often)
}
export const isPartial = (bills: Bill[], month: string, today: string) => missingIn(bills, month, today).length > 0
/** How much more or less than the month before, and which bill changed the most; null when there is nothing to compare. */
export function changeIn(bills: Bill[], month: string) {
  const [now, old] = [month, addMonths(month, -1)].map((m) => bills.filter((b) => b.month === m))
  if (!now.length || !old.length) return null
  const by = Math.round((sumOf(now) - sumOf(old)) * 100) / 100
  const of = (rows: Bill[], name: string) => sumOf(rows.filter((b) => billOf(b) === name))
  const names = [...new Set([...now, ...old].map(billOf))]
  const [most] = names.toSorted((a, b) => (of(now, b) - of(old, b) - of(now, a) + of(old, a)) * Math.sign(by || 1))
  return { by, most }
}
/** The last month with all of its bills, or just the last one. */
export function lastFull(bills: Bill[], today: string) {
  const months = [...new Set(bills.map((b) => b.month))].sort().reverse()
  return months.find((m) => !isPartial(bills, m, today)) ?? months[0] ?? `${today.slice(0, 7)}-01`
}
/** For a month that has something to pay. */
export function averageOf(bills: Bill[], skip: (month: string) => boolean = () => false) {
  const full = bills.filter((b) => !skip(b.month))
  return full.length ? sumOf(full) / new Set(full.map((b) => b.month)).size : null
}

/** "1 094,77 €"; the space does not break. */
export const bigMoney = (n: number, cents = true) => `${n.toFixed(cents ? 2 : 0).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0').replace('.', ',')} €`
