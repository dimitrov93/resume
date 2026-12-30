'use client'

import { addDays, todayIso } from './dates'
import { doseOf, type Happening } from './kids'
import { useStore } from './store'
import type { Kid, KidItem, PlanChange } from './types'

/** Longer than the toast that can bring something back. */
const KEEP_PHOTOS = 8000

/** What is done with the children; every change can be taken back from the toast. */
export function useKids() {
  const { data, me, add, addMany, edit, remove, dropDocument, say } = useStore()

  const giveDose = async (course: KidItem, slot: number) => {
    const given = doseOf(data.kid_doses, course.id, slot)
    if (given) return void remove('kid_doses', given.id)
    const id = await add('kid_doses', { item_id: course.id, day: todayIso(), slot, given_by: me, given_at: new Date().toISOString() })
    if (id) say('Записано.', () => void remove('kid_doses', id))
  }
  const stopCourse = async (course: KidItem) => {
    if (!(await edit('kid_items', course.id, { until: addDays(todayIso(), -1) }))) return false
    say(`Спряно: ${course.title}`, () => void edit('kid_items', course.id, { until: course.until }))
    return true
  }
  /** Changes only one day of an activity. */
  const changeDay = async ({ item, day }: Pick<Happening, 'item' | 'day'>, change: PlanChange, text?: string) => {
    const old = item.data
    // Days that have passed are not needed any more.
    const changes = Object.fromEntries(Object.entries(old.changes ?? {}).filter(([d]) => d >= addDays(todayIso(), -7)))
    if (!(await edit('kid_items', item.id, { data: { ...old, changes: { ...changes, [day]: { ...changes[day], ...change } } } }))) return false
    if (text) say(text, () => void edit('kid_items', item.id, { data: old }))
    return true
  }
  const pay = async (fee: KidItem) => {
    const bill = crypto.randomUUID()
    if (!(await edit('kid_items', fee.id, { done: true }))) return
    const inBills = await add('bills', { id: bill, name: fee.title.slice(0, 60), subscription: false, month: `${todayIso().slice(0, 7)}-01`, amount: fee.data.amount })
    if (!inBills) return void edit('kid_items', fee.id, { done: false })
    say('Платено. Записано е и в „Сметки“.', () => {
      void edit('kid_items', fee.id, { done: false })
      void remove('bills', bill)
    })
  }
  const dropItem = async (item: KidItem) => {
    const doses = data.kid_doses.filter((d) => d.item_id === item.id)
    if (!(await remove('kid_items', item.id))) return false
    const path = item.data.photo?.path
    const timer = path ? setTimeout(() => void dropDocument(path), KEEP_PHOTOS) : undefined
    say(`Изтрито: ${item.title}`, async () => {
      clearTimeout(timer)
      if ((await add('kid_items', item)) && doses.length) void addMany('kid_doses', doses)
    })
    return true
  }
  const dropKid = async (kid: Kid) => {
    const items = data.kid_items.filter((i) => i.kid_id === kid.id)
    const doses = data.kid_doses.filter((d) => items.some((i) => i.id === d.item_id))
    if (!(await remove('kids', kid.id))) return false
    const paths = items.flatMap((i) => i.data.photo?.path ?? [])
    const timer = setTimeout(() => paths.forEach((p) => void dropDocument(p)), KEEP_PHOTOS)
    say(`Изтрито: ${kid.name}`, async () => {
      clearTimeout(timer)
      if (!(await add('kids', kid))) return
      if (items.length && (await addMany('kid_items', items)) && doses.length) void addMany('kid_doses', doses)
    })
    return true
  }
  return { giveDose, stopCourse, changeDay, pay, dropItem, dropKid }
}

/** The name of who takes a child: "ти" for me, "" for nobody and for a person who is not here any more. */
export function useWho() {
  const { data, me } = useStore()
  return (who: string) => (who === me ? 'ти' : (data.members.find((m) => m.user_id === who)?.name ?? data.kid_items.find((i) => i.id === who)?.title ?? ''))
}
