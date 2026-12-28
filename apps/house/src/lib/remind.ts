import { todayIso } from './dates.ts'

const pad = (n: number) => String(n).padStart(2, '0')
const LAST = 21

/** "18:00:00" from the database -> "18:00" */
export const hourOf = (time: string) => time.slice(0, 5)
/** "9:00, 18:00" */
export const hoursLabel = (remind: string[]) => remind.map((t) => hourOf(t).replace(/^0/, '')).join(', ')
/** The chosen hours as they are saved: no empty ones, no doubles, in order. */
export const cleanHours = (hours: string[]) => [...new Set(hours.filter(Boolean).map(hourOf))].sort()

/** True when it is too late to remind at this hour. */
export function isPast(due: string, hour: string, now = new Date()) {
  const today = todayIso(now)
  return due < today || (due === today && hour <= `${pad(now.getHours())}:${pad(now.getMinutes())}`)
}

/** The hour to begin with: 9 in the morning, for today the next full hour, and three hours after the last chosen one. */
export function nextHour(due: string, chosen: string[], now = new Date()) {
  const last = cleanHours(chosen).at(-1)
  const from = last ? Number(last.slice(0, 2)) + 3 : 9
  const soonest = due === todayIso(now) ? now.getHours() + 1 : 0
  return `${pad(Math.min(Math.max(from, soonest), Math.max(LAST, Math.min(soonest, 23))))}:00`
}
