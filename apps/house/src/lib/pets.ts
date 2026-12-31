import { daysUntil, shortDate, todayIso } from './dates.ts'
import { cap, many } from './text.ts'
import type { Data } from './rows'
import type { CareKind, Coat, Pet, PetCare, PetCourse, PetDose, PetKind, PetLog } from './types'

export type PetPlace = 'yard' | 'room' | 'aquarium' | 'pond' | 'desert'
const FUR: Coat[] = ['ginger', 'brown', 'black', 'white', 'grey']
/** `coats` begins with the usual one; `tile` is the colour behind it in the choice; `breed` is what its field asks for; `passport` is for those that have one. */
export const PETS: Record<PetKind, { label: string; coats: Coat[]; place: PetPlace; tile: string; breed: string; passport?: true }> = {
  dog: { label: 'Куче', coats: FUR, place: 'yard', tile: '#c3dcf0', breed: 'Порода', passport: true },
  cat: { label: 'Котка', coats: ['grey', 'ginger', 'black', 'white', 'brown'], place: 'room', tile: '#ffd98a', breed: 'Порода', passport: true },
  bunny: { label: 'Заек', coats: ['brown', 'white', 'grey', 'black', 'ginger'], place: 'yard', tile: '#d5f2e5', breed: 'Порода', passport: true },
  hamster: { label: 'Хамстер', coats: ['sand', 'ginger', 'grey', 'white', 'brown'], place: 'room', tile: '#ffe1db', breed: 'Вид' },
  guinea: { label: 'Морско свинче', coats: ['brown', 'ginger', 'black', 'white', 'grey'], place: 'room', tile: '#ffebc0', breed: 'Порода' },
  ferret: { label: 'Пор', coats: ['sand', 'brown', 'white', 'black', 'grey'], place: 'room', tile: '#d3e7e0', breed: 'Цвят и пол', passport: true },
  parrot: { label: 'Папагал', coats: ['green', 'blue', 'yellow', 'red', 'grey'], place: 'room', tile: '#dce8f4', breed: 'Вид' },
  canary: { label: 'Канарче', coats: ['yellow', 'orange', 'white', 'red', 'green'], place: 'room', tile: '#c3dcf0', breed: 'Вид' },
  fish: { label: 'Рибка', coats: ['orange', 'red', 'blue', 'yellow', 'black'], place: 'aquarium', tile: '#7cc6e6', breed: 'Вид' },
  turtle: { label: 'Костенурка', coats: ['olive', 'green', 'brown', 'sand', 'grey'], place: 'desert', tile: '#d5f2e5', breed: 'Вид' },
  lizard: { label: 'Гущер', coats: ['green', 'sand', 'olive', 'orange', 'grey'], place: 'desert', tile: '#ffebc0', breed: 'Вид' },
  snake: { label: 'Змия', coats: ['olive', 'sand', 'orange', 'green', 'black'], place: 'desert', tile: '#e6e2f3', breed: 'Вид' },
  hedgehog: { label: 'Таралеж', coats: ['brown', 'grey', 'sand', 'white', 'black'], place: 'yard', tile: '#ffd98a', breed: 'Вид' },
  chicken: { label: 'Кокошка', coats: ['white', 'ginger', 'brown', 'black', 'grey'], place: 'yard', tile: '#ffe1db', breed: 'Порода' },
  duck: { label: 'Патица', coats: ['white', 'yellow', 'brown', 'grey', 'black'], place: 'pond', tile: '#c3dcf0', breed: 'Порода' },
  goat: { label: 'Коза', coats: ['white', 'brown', 'grey', 'black', 'sand'], place: 'yard', tile: '#d5f2e5', breed: 'Порода' },
  horse: { label: 'Кон', coats: ['brown', 'black', 'ginger', 'white', 'grey'], place: 'yard', tile: '#dce8f4', breed: 'Порода' },
  other: { label: 'Друго', coats: FUR, place: 'yard', tile: '#dfeae6', breed: 'Какво животно е', passport: true },
}
export const COATS: Record<Coat, { label: string; hex: string; dark: string }> = {
  ginger: { label: 'Рижо', hex: '#f0a03c', dark: '#c46f1a' },
  brown: { label: 'Кафяво', hex: '#96643f', dark: '#64402a' },
  black: { label: 'Черно', hex: '#454a52', dark: '#262a30' },
  white: { label: 'Бяло', hex: '#f7efe2', dark: '#cdb996' },
  grey: { label: 'Сиво', hex: '#a3aeb4', dark: '#6d7a82' },
  sand: { label: 'Пясъчно', hex: '#e3bd84', dark: '#b98a4b' },
  green: { label: 'Зелено', hex: '#4fae5b', dark: '#2c7a3c' },
  blue: { label: 'Синьо', hex: '#4a9fdc', dark: '#2468a6' },
  red: { label: 'Червено', hex: '#e5533d', dark: '#a93520' },
  yellow: { label: 'Жълто', hex: '#f8cf45', dark: '#d79a12' },
  orange: { label: 'Оранжево', hex: '#f58a36', dark: '#c95a12' },
  olive: { label: 'Маслинено', hex: '#93a552', dark: '#61712c' },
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
/** What a pet with a passport is asked about until it is written once, in the words of the page. */
const FIRST: { kind: CareKind; title: string }[] = [
  { kind: 'vaccine', title: 'Ваксини' },
  { kind: 'drops', title: 'Капки за бълхи и кърлежи' },
  { kind: 'pill', title: 'Обезпара\u00adзитяване' },
]
export const notWritten = (data: Pick<Data, 'pet_care'>, pet: Pick<Pet, 'id' | 'kind'>) =>
  PETS[pet.kind].passport ? FIRST.filter(({ kind }) => !data.pet_care.some((c) => c.pet_id === pet.id && c.kind === kind)) : []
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

export const kilos = (n: number) => n.toLocaleString('bg-BG', { minimumFractionDigits: 1, maximumFractionDigits: 3 })
/** Reads "24,6 кг" and "31 килограма"; null when it is not a weight. */
export function readKilos(text: string) {
  const n = Number(text.trim().replace(/\s*(кг|kg|кил\p{L}*)\.?$/iu, '').replace(',', '.'))
  return n > 0 && n < 1000 ? Math.round(n * 1000) / 1000 : null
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
/** What someone wrote for a pet that is not among the kinds stands instead of "Друго". */
const kindOf = ({ kind, breed }: Pet) => (kind === 'other' && breed ? cap(breed) : PETS[kind].label + (breed ? `, ${breed}` : ''))
export const aboutPet = (pet: Pet) => [kindOf(pet), pet.born && age(pet.born).replaceAll(' ', '\u00a0')].filter(Boolean).join(' · ')
export const cleanChip = (s: string) => s.replace(/\D/g, '').slice(0, 15)
export const showChip = (s: string) => s.replace(/(\d{3})(?=\d)/g, '$1 ')
export const careTitle = (name: string) => cap(name.trim()).slice(0, 80)
