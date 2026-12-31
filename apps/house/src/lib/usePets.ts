'use client'

import { addDays, todayIso } from './dates'
import { doseOf, nextDue, savedText } from './pets'
import type { FoundCare } from './petPaper'
import { useStore } from './store'
import type { Pet, PetCare, PetCourse } from './types'

/** Longer than the toast that can bring the pet back. */
const KEEP_PHOTO = 8000

/** What is done with the pets; every change can be taken back from the toast. */
export function usePets() {
  const { data, me, add, addMany, edit, remove, dropDocument, say } = useStore()

  /** Writes that something was done on a day. What was already there under the same name moves on, the rest is new. */
  const saveCare = async (pet: string, care: FoundCare) => {
    const old = data.pet_care.find((c) => c.pet_id === pet && c.kind === care.kind && c.name === care.name)
    const log = crypto.randomUUID()
    const id = old?.id ?? crypto.randomUUID()
    // An older day that is written later is only for the history.
    const past = old && care.last_on < old.last_on
    if (!past && !(old ? await edit('pet_care', old.id, { ...care, note: care.note || old.note }) : await add('pet_care', { ...care, id, pet_id: pet }))) return false
    if (!(await add('pet_log', { id: log, pet_id: pet, happened_on: care.last_on, what: care.name, done_by: me }))) return false
    say(past ? 'Записано в историята.' : savedText(care.due), () => {
      void remove('pet_log', log)
      if (past) return
      if (!old) return void remove('pet_care', id)
      const { note, last_on, every_months, due } = old
      void edit('pet_care', id, { note, last_on, every_months, due })
    })
    return true
  }
  const giveCare = (care: PetCare, on = todayIso()) =>
    saveCare(care.pet_id, { kind: care.kind, name: care.name, note: care.note, last_on: on, every_months: care.every_months, due: nextDue(on, care.every_months) })

  const giveDose = async (course: PetCourse, slot: number) => {
    const given = doseOf(data.pet_doses, course.id, slot)
    if (given) return void remove('pet_doses', given.id)
    const id = await add('pet_doses', { course_id: course.id, day: todayIso(), slot, given_by: me, given_at: new Date().toISOString() })
    if (id) say('Записано.', () => void remove('pet_doses', id))
  }
  const stopCourse = async (course: PetCourse) => {
    if (!(await edit('pet_courses', course.id, { ends_on: addDays(todayIso(), -1) }))) return false
    say(`Спряно: ${course.name}`, () => void edit('pet_courses', course.id, { ends_on: course.ends_on }))
    return true
  }
  const dropCare = async (care: PetCare) => {
    if (!(await remove('pet_care', care.id))) return false
    say('Срокът е махнат.', () => void add('pet_care', care))
    return true
  }
  const dropPet = async (pet: Pet) => {
    const of = <T extends { pet_id: string }>(rows: T[]) => rows.filter((r) => r.pet_id === pet.id)
    const [care, courses, log, food] = [of(data.pet_care), of(data.pet_courses), of(data.pet_log), of(data.pet_food)]
    const doses = data.pet_doses.filter((d) => courses.some((c) => c.id === d.course_id))
    if (!(await remove('pets', pet.id))) return
    const { photo } = pet
    const timer = photo ? setTimeout(() => void dropDocument(photo.path), KEEP_PHOTO) : undefined
    say(`Изтрито: ${pet.name}`, async () => {
      clearTimeout(timer)
      if (!(await add('pets', pet))) return
      if (care.length) void addMany('pet_care', care)
      if (log.length) void addMany('pet_log', log)
      if (food.length) void addMany('pet_food', food)
      if (courses.length && (await addMany('pet_courses', courses)) && doses.length) void addMany('pet_doses', doses)
    })
  }
  return { saveCare, giveCare, giveDose, stopCourse, dropCare, dropPet }
}
