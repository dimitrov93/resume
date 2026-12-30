import { addDays, isDate, todayIso } from './dates.ts'
import { guessList } from './guess.ts'
import { cleanHours, isPast, nextHour } from './remind.ts'
import { isChain, textRow, wishFrom, type DraftRow } from './taskRows.ts'
import { cap } from './text.ts'
import { LISTS, REPEATS, type ListId, type Member, type Repeat, type TaskFields } from './types.ts'
import { UNITS, type Unit } from './units.ts'
import type { Wish } from './wish.ts'

/** What the `read-tasks` function answers. */
export type HeardTasks = {
  heard: string
  tasks: {
    title: string
    due: string | null
    /** A reminder was asked for, maybe without an hour. */
    remind: boolean
    hours: string[]
    /** "me", "together" or the name of another person. */
    who: string
    list: string
    repeat: string | null
    note: string
    /** For a list: its rows. `buy` is something from a store. */
    rows?: { title: string; buy: boolean; store: string | null; amount: number | null; unit: string | null }[]
  }[]
}
/** A task that is not saved yet. It keeps its id when it is saved. */
export type SaidTask = TaskFields & { id: string; /** Missing in drafts from before there were lists. */ rows?: DraftRow[] }
/** `wish`: the product to look for in the stores. */
export type HeardTask = Omit<SaidTask, 'rows'> & { rows: (DraftRow & { wish?: Wish })[] }

const isHour = (hour: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(hour)

/** The tasks as they can be saved; what was not said or is not possible gets the usual value. */
export function tasksFrom(heard: HeardTasks, me: string, members: Pick<Member, 'user_id' | 'name'>[], now = new Date()): HeardTask[] {
  const today = todayIso(now)
  const personOf = (who: string) => {
    if (who === 'together') return null
    return members.find((m) => m.name.toLowerCase() === who.trim().toLowerCase())?.user_id ?? me
  }
  return heard.tasks.flatMap((t) => {
    const title = cap(t.title.trim().replace(/\s+/g, ' ')).slice(0, 200)
    if (!title) return []
    const hours = cleanHours(t.hours.filter(isHour)).slice(0, 6)
    const repeat = t.repeat && t.repeat in REPEATS ? (t.repeat as Repeat) : null
    let due = t.due && isDate(t.due) ? t.due : null
    if (due && due < today) due = today
    // A reminder and a repeating need a day to start from.
    if (!due && (t.remind || hours.length || repeat)) due = hours.length && hours.every((h) => isPast(today, h, now)) ? addDays(today, 1) : today
    return {
      id: crypto.randomUUID(),
      title,
      due,
      assignee: personOf(t.who),
      list: t.list in LISTS ? (t.list as ListId) : guessList(title),
      repeat,
      remind: due && t.remind && !hours.length ? [nextHour(due, [], now)] : hours,
      note: t.note.trim().slice(0, 300),
      rows: (t.rows ?? []).filter((r) => r.title.trim()).slice(0, 60).map((r) => ({
        ...textRow(r.title),
        ...(r.buy ? { wish: wishFrom(r.title, { store: isChain(r.store) ? r.store : null, amount: r.amount, unit: r.unit && r.unit in UNITS ? (r.unit as Unit) : null }) } : {}),
      })),
    }
  })
}
