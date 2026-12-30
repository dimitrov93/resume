import { daysUntil, shortDate, todayIso } from './dates.ts'
import { cap, many } from './text.ts'
import type { Data } from './rows'
import type { CareKind, Coat, Pet, PetCare, PetCourse, PetDose, PetKind, PetLog } from './types'

export const PETS: Record<PetKind, string> = { dog: 'Куче', cat: 'Котка', bunny: 'Заек', other: 'Друго' }
export const COATS: Record<Coat, { label: string; hex: string; dark: string }> = {
  ginger: { label: 'Рижо', hex: '#f0a03c', dark: '#c46f1a' },
  brown: { label: 'Кафяво', hex: '#96643f', dark: '#64402a' },
  black: { label: 'Черно', hex: '#454a52', dark: '#262a30' },
  white: { label: 'Бяло', hex: '#f7efe2', dark: '#cdb996' },
  grey: { label: 'Сиво', hex: '#a3aeb4', dark: '#6d7a82' },
}
/** `names` are the ready ones; `every` is after how many months it is needed again, until a person says otherwise. */
export const CARE: Record<CareKind, { label: string; names: { label: string; name: string }[]; every: number; hint: string; soon?: string }> = {
  vaccine: { label: 'Ваксина', names: [{ label: 'Бяс', name: 'Ваксина бяс' }, { label: 'Комбинирана', name: 'Комбинирана ваксина' }], every: 12, hint: 'име от стикера в паспорта', soon: 'Ветеринарят може да каже друг срок.' },
  drops: { label: 'Капки', names: [{ label: 'Бълхи и кърлежи', name: 'Капки за бълхи и кърлежи' }], every: 1, hint: 'марка и размер на пипетата', soon: 'Точният срок е на опаковката.' },
  pill: { label: 'Хапче', names: [{ label: 'Глисти', name: 'Хапче за глисти' }, { label: 'Бълхи и кърлежи', name: 'Хапче за бълхи и кърлежи' }], every: 3, hint: 'марка и колко хапчета', soon: 'Точният срок е на опаковката.' },
  visit: { label: 'Преглед', names: [{ label: 'Преглед', name: 'Преглед' }, { label: 'Изследвания', name: 'Изследвания' }], every: 0, hint: 'какво каза ветеринарят' },
  grooming: { label: 'Къпане и нокти', names: [{ label: 'Къпане', name: 'Къпане' }, { label: 'Нокти', name: 'Нокти' }, { label: 'Подстригване', name: 'Подстригване' }], every: 1, hint: 'каквото искаш да запомниш' },
}
const EVERY: Record<number, string> = { 0: 'Не', 1: 'Всеки месец', 3: '3 месеца', 6: '6 месеца', 12: 'Всяка година' }
/** The choices for how often, with the one that is set now even when it is not among them. */
export const everyOptions = (now: number) => [...new Set([0, 1, 3, 6, 12, now])].sort((a, b) => a - b).map((value) => ({ value, label: EVERY[value] ?? `${value} месеца` }))

export const petUrl = (id: string) => `/dom/lyubimtsi?koi=${id}`

/** The same day after so many months, or the last one when that month is shorter. */
export function addMonths(iso: string, months: number) {
  const [year, month, day] = iso.split('-').map(Number)
  const at = year * 12 + month - 1 + months
  const [y, m] = [Math.floor(at / 12), (at % 12) + 1]
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${y}-${String(m).padStart(2, '0')}-${String(Math.min(day, last)).padStart(2, '0')}`
}
export const nextDue = (last: string, every: number) => (every ? addMonths(last, every) : null)

export function age(born: string, today = todayIso()) {
  const [a, b] = [born, today].map((d) => d.split('-').map(Number))
  const months = (b[0] - a[0]) * 12 + b[1] - a[1] - (b[2] < a[2] ? 1 : 0)
  if (months < 1) return 'под месец'
  return months < 12 ? many(months, 'месец', 'месеца') : many(Math.floor(months / 12), 'година', 'години')
}

/** "след 12 дни", "след 3 месеца", "закъснява 2 дни" */
export function whenDue(due: string, today = todayIso()) {
  const n = daysUntil(due, today)
  if (n === 0) return 'днес'
  if (n === 1) return 'утре'
  if (n === -1) return 'от вчера'
  if (n < 0) return `закъснява ${-n} дни`
  return n > 60 ? `след ${Math.round(n / 30.4)} месеца` : `след ${n} дни`
}
const SOON = 14
export const dueTone = (due: string, today = todayIso()) => {
  const n = daysUntil(due, today)
  return n < 0 ? 'late' : n <= SOON ? 'soon' : 'ok'
}

export const kilos = (n: number) => n.toLocaleString('bg-BG', { minimumFractionDigits: 1, maximumFractionDigits: 2 })
/** Reads "24,6 кг"; null when it is not a weight. */
export function readKilos(text: string) {
  const n = Number(text.trim().replace(/\s*(кг|kg)\.?$/i, '').replace(',', '.'))
  return n > 0 && n < 1000 ? Math.round(n * 100) / 100 : null
}

type PetRows = Pick<Data, 'pet_care' | 'pet_log'>
/** What comes next for a pet, the nearest first. */
export const careOf = (data: PetRows, pet: string) =>
  data.pet_care.filter((c): c is PetCare & { due: string } => c.pet_id === pet && !!c.due).sort((a, b) => a.due.localeCompare(b.due))
/** The weighings, the oldest first; two on one day are one, the later. */
export function weightsOf(data: PetRows, pet: string) {
  // The log comes with the newest first.
  const rows = data.pet_log.filter((l): l is PetLog & { kg: number } => l.pet_id === pet && l.kg != null)
  const byDay = new Map<string, number>()
  for (const l of [...rows].reverse()) byDay.set(l.happened_on, Number(l.kg))
  return [...byDay].map(([day, kg]) => ({ day, kg })).sort((a, b) => a.day.localeCompare(b.day))
}

export const isRunning = (c: PetCourse, today = todayIso()) => c.starts_on <= today && today <= c.ends_on
export const courseDay = (c: PetCourse, today = todayIso()) => `ден ${daysUntil(today, c.starts_on) + 1} от ${daysUntil(c.ends_on, c.starts_on) + 1}`
const SLOTS: Record<number, string[]> = { 1: ['Днес'], 2: ['Сутрин', 'Вечер'], 3: ['Сутрин', 'Обед', 'Вечер'] }
export const slotsOf = (c: Pick<PetCourse, 'times'>) => SLOTS[c.times] ?? SLOTS[1]
export const doseOf = (doses: PetDose[], course: string, slot: number, today = todayIso()) => doses.find((d) => d.course_id === course && d.day === today && d.slot === slot)

export type PetJob = { pet: Pet; care: PetCare & { due: string } } | { pet: Pet; course: PetCourse; slot: number }
/** What the pets need today or needed before, and how much of today is already done. */
export function petsToday(data: Pick<Data, 'pets' | 'pet_care' | 'pet_courses' | 'pet_doses'>, today = todayIso()): { open: PetJob[]; done: number } {
  const open: PetJob[] = []
  let done = 0
  for (const pet of data.pets) {
    for (const care of data.pet_care.filter((c) => c.pet_id === pet.id)) {
      if (care.due && care.due <= today) open.push({ pet, care: care as PetCare & { due: string } })
      else if (care.last_on === today) done++
    }
    for (const course of data.pet_courses.filter((c) => c.pet_id === pet.id && isRunning(c, today)))
      slotsOf(course).forEach((_, slot) => (doseOf(data.pet_doses, course.id, slot, today) ? done++ : open.push({ pet, course, slot })))
  }
  return { open, done }
}

export const savedText = (due: string | null) => (due ? `Записано. Следващото е на ${shortDate(due)}.` : 'Записано.')
export const aboutPet = (pet: Pet) => [PETS[pet.kind] + (pet.breed ? `, ${pet.breed}` : ''), pet.born && age(pet.born).replaceAll(' ', '\u00a0')].filter(Boolean).join(' · ')
export const cleanChip = (s: string) => s.replace(/\D/g, '').slice(0, 15)
export const showChip = (s: string) => s.replace(/(\d{3})(?=\d)/g, '$1 ')
export const careTitle = (name: string) => cap(name.trim()).slice(0, 80)
