import { cap } from './text.ts'

const WEEKDAYS = ['неделя', 'понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'събота']
const MONTHS = ['яну', 'фев', 'март', 'апр', 'май', 'юни', 'юли', 'авг', 'септ', 'окт', 'ное', 'дек']

const pad = (n: number) => String(n).padStart(2, '0')

const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayIso = (now = new Date()) => toIso(now)

/** Noon keeps the arithmetic safe across daylight saving changes. */
const parse = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`)

/** A day that exists: "2026-02-30" is not one. */
export const isDate = (iso: string) => /^\d{4}-\d\d-\d\d$/.test(iso) && !Number.isNaN(parse(iso).getTime()) && toIso(parse(iso)) === iso

export function addDays(iso: string, days: number) {
  const d = parse(iso)
  d.setDate(d.getDate() + days)
  return toIso(d)
}

export const daysUntil = (iso: string, today = todayIso()) =>
  Math.round((parse(iso).getTime() - parse(today).getTime()) / 864e5)

export function shortDate(iso: string, today = todayIso()) {
  const d = parse(iso)
  const year = d.getFullYear() === parse(today).getFullYear() || Math.abs(daysUntil(iso, today)) < 180 ? '' : ` ${d.getFullYear()}`
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${year}`
}

export function longToday(today = todayIso()) {
  const d = parse(today)
  return cap(d.toLocaleDateString('bg-BG', { weekday: 'long', day: 'numeric', month: 'long' }))
}

export function dueLabel(due: string | null, today = todayIso()) {
  if (!due) return 'Без дата'
  const n = daysUntil(due, today)
  if (n === 0) return 'Днес'
  if (n === 1) return 'Утре'
  if (n < 0) return `${shortDate(due, today)}, закъсняла`
  return n < 7 ? `${cap(WEEKDAYS[parse(due).getDay()])}, ${shortDate(due, today)}` : shortDate(due, today)
}

/** `at` is a timestamp in UTC; the day and hour shown are local. */
export function doneLabel(at: string, today = todayIso()) {
  const d = new Date(at)
  const day = toIso(d)
  if (day === today) return `Свършена в ${d.getHours()}:${pad(d.getMinutes())}`
  return day === addDays(today, -1) ? 'Свършена вчера' : `Свършена на ${shortDate(day, today)}`
}
export const isToday = (at: string, today = todayIso()) => toIso(new Date(at)) === today

/** "неделя" */
export const weekday = (iso: string) => WEEKDAYS[parse(iso).getDay()]

/** "Неделя, 27 дек" for a finished shopping; `at` is a timestamp in UTC. */
export function tripDay(at: string, today = todayIso()) {
  const day = toIso(new Date(at))
  if (day === today) return 'Днес'
  return day === addDays(today, -1) ? 'Вчера' : `${cap(WEEKDAYS[parse(day).getDay()])}, ${shortDate(day, today)}`
}
/** The number and the short weekday of a finished shopping: 27 and "нед". */
export function dayAndWeekday(at: string) {
  const d = new Date(at)
  return { day: d.getDate(), weekday: WEEKDAYS[d.getDay()].slice(0, 3) }
}
export const clock = (at: string) => new Date(at).toLocaleTimeString('bg-BG', { hour: 'numeric', minute: '2-digit' })
/** "Декември", with the year when it is not this one. */
export function monthName(at: string, today = todayIso()) {
  const d = new Date(at)
  const year = d.getFullYear() === parse(today).getFullYear() ? '' : ` ${d.getFullYear()}`
  return cap(d.toLocaleDateString('bg-BG', { month: 'long' })) + year
}

/** "утре в 10:00": a moment in the next day or so; `at` is a timestamp in UTC. */
export function nextTime(at: string, today = todayIso()) {
  const d = new Date(at)
  const day = toIso(d)
  return `${day === today ? 'днес' : day === addDays(today, 1) ? 'утре' : `на ${shortDate(day, today)}`} в ${d.getHours()}:${pad(d.getMinutes())}`
}

export function inDays(iso: string, today = todayIso()) {
  const n = daysUntil(iso, today)
  if (n < 0) return 'изтекла'
  if (n === 0) return 'днес'
  return n === 1 ? '1 ден' : `${n} дни`
}

/** The days of a month as a calendar shows them, from Monday; null is an empty place before the first one. */
export function monthDays(month: string): (string | null)[] {
  const first = parse(`${month.slice(0, 7)}-01`)
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  return [...Array<null>((first.getDay() + 6) % 7).fill(null), ...Array.from({ length: count }, (_, i) => `${month.slice(0, 7)}-${pad(i + 1)}`)]
}

/** "масло в сряда" -> { title: "Масло", due: next Wednesday }. No day word -> due is undefined. */
export function readDay(text: string, today = todayIso()): { title: string; due?: string } {
  const words = ['днес', 'утре', ...WEEKDAYS]
  const match = text.match(new RegExp(`(^|\\s)(?:в(?:ъв)?\\s+)?(${words.join('|')})(?=$|[\\s.,!])`, 'i'))
  if (!match) return { title: cap(text.trim()) }
  const word = match[2].toLowerCase()
  const offset =
    word === 'днес' ? 0 : word === 'утре' ? 1 : (WEEKDAYS.indexOf(word) - parse(today).getDay() + 7) % 7 || 7
  const title = text.replace(match[0], ' ').replace(/\s+/g, ' ').trim()
  return { title: cap(title), due: addDays(today, offset) }
}
