import { addDays, daysUntil, shortDate, todayIso } from './dates.ts'
import { addMonths, age } from './pets.ts'
import type { Data } from './rows'
import { cap, many } from './text.ts'
import type { Activity, Kid, KidCut, KidDose, KidHair, KidItem, KidRole, KidShirt, KidSkin, MemoryKind } from './types'

export const HAIRS: Record<KidHair, { label: string; hex: string }> = { brown: { label: 'Кафява', hex: '#6b4226' }, black: { label: 'Черна', hex: '#2b2a30' }, blond: { label: 'Руса', hex: '#eab64e' }, red: { label: 'Рижа', hex: '#c65a24' } }
export const SHIRTS: Record<KidShirt, { label: string; hex: string }> = { coral: { label: 'Червен', hex: '#e5533d' }, sky: { label: 'Син', hex: '#3f86c6' }, leaf: { label: 'Зелен', hex: '#1d9a70' }, plum: { label: 'Лилав', hex: '#8a5aa8' } }
export const SKINS: Record<KidSkin, { label: string; hex: string }> = { light: { label: 'Светла', hex: '#f8d0ae' }, tan: { label: 'Мургава', hex: '#e8b07f' }, dark: { label: 'Тъмна', hex: '#a86c43' } }
export const CUTS: Record<KidCut, string> = { curly: 'Къдрава', short: 'Къса', tails: 'Опашки', long: 'Дълга' }
export const ACTIVITIES: Record<Activity, string> = { swim: 'Плуване', ball: 'Футбол', dance: 'Танци', lang: 'Английски', music: 'Музика', art: 'Рисуване', lesson: 'Урок', other: 'Друго' }
export const ROLES: Record<KidRole, string> = { doctor: 'Личен лекар', teacher: 'Учител', coach: 'Треньор', tutor: 'Частен урок', sitter: 'Детегледач', family: 'Роднина', other: 'Друг' }
export const MEMORIES: Record<MemoryKind, string> = { word: 'Първа дума', steps: 'Първи стъпки', tooth: 'Първо зъбче', lost: 'Падна зъбче', funny: 'Смешна случка', other: 'Друго' }
export const DOCTORS = ['Педиатър', 'Зъболекар', 'Уши, нос, гърло', 'Очен лекар', 'Алерголог', 'Кожен лекар', 'Ортопед', 'Друг лекар']
/** With a plain minus, as they are saved. */
export const BLOODS = ['0+', 'A+', 'B+', 'AB+', '0-', 'A-', 'B-', 'AB-']
export const showBlood = (blood: string) => blood.replace('-', '−')
export const REMINDS = [0, 10, 20, 30, 45, 60, 90]
export const WEEK = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд']

export type KidPart = 'lekar' | 'vaksini' | 'rastezh' | 'gradina' | 'spomeni' | 'kontakti'
export const kidUrl = (id: string, part?: KidPart) => `/dom/detsa?koe=${id}${part ? `&chast=${part}` : ''}`

/** "08:00:00" as "8:00" */
export const hm = (time: string) => time.slice(0, 5).replace(/^0/, '')
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
export function earlier(time: string, by: number) {
  const m = (minutes(time) - by + 1440) % 1440
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
}
/** 0 is Monday. */
export const dayOfWeek = (iso: string) => (new Date(`${iso}T12:00:00`).getDay() + 6) % 7
export const mondayOf = (iso: string) => addDays(iso, -dayOfWeek(iso))
export function weekTitle(monday: string, today = todayIso()) {
  const weeks = daysUntil(monday, mondayOf(today)) / 7
  if (weeks === 0) return 'Тази седмица'
  return weeks === 1 ? 'Следващата седмица' : `${shortDate(monday, today)} до ${shortDate(addDays(monday, 6), today)}`
}
/** "утре", "след 6 дни", "след 3 месеца" */
export function inTime(day: string, today = todayIso()) {
  const n = daysUntil(day, today)
  if (n < 0) return shortDate(day, today)
  if (n < 2) return n ? 'утре' : 'днес'
  return n > 60 ? `след ${Math.round(n / 30.4)} месеца` : `след ${n} дни`
}

/** Something at an hour of one day. */
export type Happening = { item: KidItem; kid: Kid; day: string; at: string; ends: string; who: string; back: string; off: boolean }
type KidRows = Pick<Data, 'kids' | 'kid_items'>
/** What the children have on a day, by the hour. */
export function happeningsOf({ kids, kid_items }: KidRows, day: string, only?: string): Happening[] {
  const list: Happening[] = []
  for (const item of kid_items) {
    const kid = kids.find((k) => k.id === item.kid_id)
    if (!kid || (only && kid.id !== only)) continue
    const base = { item, kid, day, at: item.at ?? '', ends: item.data.ends ?? '', who: item.who, back: item.data.back ?? '', off: false }
    if (item.kind === 'plan' && item.days.includes(dayOfWeek(day))) {
      const change = item.data.changes?.[day]
      list.push({ ...base, who: change?.who ?? base.who, back: change?.back ?? base.back, off: !!change?.off })
    } else if (item.day === day && ((item.kind === 'visit' && !item.done) || item.kind === 'event')) list.push({ ...base, back: item.who })
  }
  return list.sort((a, b) => a.at.localeCompare(b.at))
}
/** The next thing of a child in the coming two weeks. */
export function nextOf(rows: KidRows, kid: string, today = todayIso()) {
  for (let i = 0; i < 14; i++) {
    const found = happeningsOf(rows, addDays(today, i), kid).find((h) => !h.off)
    if (found) return found
  }
}
/** What the drawing of the child does on a day. */
export const gearOf = (rows: KidRows, kid: string, day: string): Activity | undefined => happeningsOf(rows, day, kid).find((h) => !h.off && h.item.kind === 'plan')?.item.data.activity

const TOGETHER = 30
/** One person who takes two children at the same time; the first is the one that can be given to somebody else. */
export function clashOf(all: Happening[]): [Happening, Happening] | null {
  const list = all.filter((h) => !h.off && h.who)
  for (const a of list)
    for (const b of list)
      if (a.kid.id < b.kid.id && a.who === b.who && a.at && b.at && Math.abs(minutes(a.at) - minutes(b.at)) < TOGETHER && !(a.at === b.at && a.item.title === b.item.title && a.item.data.place === b.item.data.place)) {
        if (a.item.kind === 'plan') return [a, b]
        if (b.item.kind === 'plan') return [b, a]
      }
  return null
}
/** "ти водиш, Мила взима"; `name` gives "ти" for me and '' for who is not there any more. */
export function driveText({ item, who, back }: Pick<Happening, 'item' | 'who' | 'back'>, name: (who: string) => string) {
  const [w, b] = [name(who), name(back)]
  if (item.kind === 'event') return item.note
  if (item.kind === 'visit') return w && `${w} ${w === 'ти' ? 'водиш' : 'води'}`
  if (!w && !b) return ''
  if (who === back) return `${w} ${w === 'ти' ? 'водиш и взимаш' : 'води и взима'}`
  return [w && `${w} ${w === 'ти' ? 'водиш' : 'води'}`, b && `${b} ${b === 'ти' ? 'взимаш' : 'взима'}`].filter(Boolean).join(', ')
}

type Vaccine = { key: string; name: string; when: string } & ({ months: number } | { year: number })
/** The mandatory calendar of Bulgaria for 2026 (Наредба № 15). From 6 years on it goes by the calendar year in which the child gets that old. The keys are also in 0035_kids.sql. */
export const VACCINES: Vaccine[] = [
  { key: 'hepb', name: 'Хепатит B', when: 'при раждане', months: 0 },
  { key: 'bcg1', name: 'Туберкулоза (БЦЖ)', when: 'при раждане', months: 0 },
  { key: 'hexa1', name: 'Шесткомпонентна', when: 'на 2 месеца, 1-ва доза', months: 2 },
  { key: 'pcv1', name: 'Пневмококи', when: 'на 2 месеца, 1-ва доза', months: 2 },
  { key: 'hexa2', name: 'Шесткомпонентна', when: 'на 3 месеца, 2-ра доза', months: 3 },
  { key: 'hexa3', name: 'Шесткомпонентна', when: 'на 4 месеца, 3-та доза', months: 4 },
  { key: 'pcv2', name: 'Пневмококи', when: 'на 4 месеца, 2-ра доза', months: 4 },
  { key: 'pcv3', name: 'Пневмококи', when: 'на 12 месеца, 3-та доза', months: 12 },
  { key: 'mmr1', name: 'Морбили, паротит, рубеола', when: 'на 13 месеца, 1-ва доза', months: 13 },
  { key: 'penta', name: 'Петкомпонентна', when: 'на 16 месеца', months: 16 },
  { key: 'tetra', name: 'Дифтерия, тетанус, коклюш, полиомиелит', when: 'в годината на 6', year: 6 },
  { key: 'bcg2', name: 'Туберкулоза (БЦЖ)', when: 'в годината на 7, след проба Манту', year: 7 },
  { key: 'mmr2', name: 'Морбили, паротит, рубеола', when: 'в годината на 12, 2-ра доза', year: 12 },
  { key: 'tdap', name: 'Дифтерия, тетанус, коклюш', when: 'в годината на 12', year: 12 },
  { key: 'td', name: 'Дифтерия, тетанус', when: 'в годината на 17', year: 17 },
]
const isGiven = (kid: Pick<Kid, 'vaccines'>, v: Vaccine) => v.key in kid.vaccines
/** `past`: its time has gone by; `now`: it has come or comes in two weeks. */
export function vaccineTime(born: string, v: Vaccine, today = todayIso()): { state: 'past' | 'now' | 'later'; text: string } {
  if ('months' in v) {
    const day = addMonths(born, v.months)
    const n = daysUntil(day, today)
    // Two months of delay is still "now": colds move vaccines.
    return n < -60 ? { state: 'past', text: 'време е' } : n <= 0 ? { state: 'now', text: 'време е' } : { state: n <= 14 ? 'now' : 'later', text: inTime(day, today) }
  }
  const years = Number(born.slice(0, 4)) + v.year - Number(today.slice(0, 4))
  return years < 0 ? { state: 'past', text: 'време е' } : years ? { state: 'later', text: `през ${Number(born.slice(0, 4)) + v.year}` } : { state: 'now', text: 'тази година' }
}
export function vaccinesOf(kid: Kid, today = todayIso()) {
  const given = VACCINES.filter((v) => isGiven(kid, v))
  const ahead = VACCINES.filter((v) => !isGiven(kid, v))
  return { given, ahead, missed: kid.born ? ahead.filter((v) => vaccineTime(kid.born!, v, today).state === 'past') : [] }
}

export const itemsOf = (items: KidItem[], kid: string, kind: KidItem['kind']) => items.filter((i) => i.kind === kind && (i.kid_id === kid || !i.kid_id))
const byDay = (a: KidItem, b: KidItem) => (a.day ?? '').localeCompare(b.day ?? '') || (a.at ?? '').localeCompare(b.at ?? '')
export const inOrder = (items: KidItem[]) => [...items].sort(byDay)
export const lastFirst = (items: KidItem[]) => [...items].sort((a, b) => byDay(b, a))
/** The measurements, the oldest first; two on one day are one. */
export function measuresOf(items: KidItem[], kid: string, what: 'cm' | 'kg') {
  const days = new Map<string, number>()
  for (const i of itemsOf(items, kid, 'measure')) if (i.data[what]) days.set(i.day!, Number(i.data[what]))
  return [...days].map(([day, value]) => ({ day, value })).sort((a, b) => a.day.localeCompare(b.day))
}
/** Reads "112,5"; null when it is not in the range of a child. */
export function readSize(text: string, max: number) {
  const n = Number(text.trim().replace(/\s*(кг|см)\.?$/i, '').replace(',', '.'))
  return n > 0 && n <= max ? Math.round(n * 100) / 100 : null
}
export const showSize = (n: number) => String(n).replace('.', ',')

export const runs = (c: KidItem, today = todayIso()) => c.day! <= today && today <= c.until!
export const courseDays = (c: KidItem, today = todayIso()) => `ден ${daysUntil(today, c.day!) + 1} от ${daysUntil(c.until!, c.day!) + 1}`
export const doseOf = (doses: KidDose[], item: string, slot: number, today = todayIso()) => doses.find((d) => d.item_id === item && d.day === today && d.slot === slot)

export type KidJob = { kid: Kid; course: KidItem; slot: number }
/** What the children have today: at an hour, medicines still to give, fees to pay; `done` is how many doses were given. */
export function kidsToday(data: Pick<Data, 'kids' | 'kid_items' | 'kid_doses'>, today = todayIso()) {
  const open: KidJob[] = []
  let done = 0
  for (const kid of data.kids)
    for (const course of itemsOf(data.kid_items, kid.id, 'course').filter((c) => runs(c, today)))
      course.hours.forEach((_, slot) => (doseOf(data.kid_doses, course.id, slot, today) ? done++ : open.push({ kid, course, slot })))
  const fees = inOrder(data.kid_items.filter((i) => i.kind === 'fee' && !i.done && i.day! <= today))
  return { happenings: happeningsOf(data, today).filter((h) => !h.off), open, fees, done }
}

export const isBaby = (kid: Pick<Kid, 'born'>, today = todayIso()) => !!kid.born && addMonths(kid.born, 24) > today
/** A month and a half says more for a baby than "1 година". */
export function kidAge(born: string, day = todayIso()) {
  const months = Array.from({ length: 24 }, (_, i) => i + 1).find((m) => addMonths(born, m) > day)
  return months && months > 12 ? `${months - 1} месеца` : age(born, day)
}
export const aboutKid = (kid: Kid) => [kid.born && kidAge(kid.born).replaceAll(' ', '\u00a0'), kid.place].filter(Boolean).join(' · ')
export const schoolName = ({ place, born }: Pick<Kid, 'place' | 'born'>, today = todayIso()) => {
  if (/град|ясл|груп/i.test(place)) return 'Градина'
  if (/клас|учил/i.test(place)) return 'Училище'
  return born && addMonths(born, 7 * 12) > today ? 'Градина' : 'Училище'
}
export const allergyText = (kid: Kid) => (kid.allergies.length ? `Алергия: ${kid.allergies.map((a) => a.name.toLowerCase()).join(', ')}` : 'Няма записани алергии')
export const titled = (text: string) => cap(text.trim()).slice(0, 120)

/** The small line of every part of a child. */
export function partNotes(kid: Kid, items: KidItem[], today = todayIso()): Record<KidPart, string> {
  const of = (kind: KidItem['kind']) => itemsOf(items, kid.id, kind)
  const visit = inOrder(of('visit')).find((v) => !v.done)
  const { ahead, missed } = vaccinesOf(kid, today)
  const fee = inOrder(of('fee')).find((f) => !f.done)
  const left = kid.bag.filter((b) => !b.packed).length
  const [cm, kg] = [measuresOf(items, kid.id, 'cm').at(-1), measuresOf(items, kid.id, 'kg').at(-1)]
  const [memories, people] = [of('memory').length, of('person').length]
  return {
    lekar: visit ? `${visit.title}, ${inTime(visit.day!, today)}` : 'няма записан час',
    vaksini: !kid.born ? 'добави рожден ден' : missed.length > 1 ? `${missed.length} неотбелязани` : ahead.length ? `следваща: ${vaccineTime(kid.born, ahead[0], today).text}` : 'всички са сложени',
    rastezh: [cm && `${showSize(cm.value)} см`, kg && `${showSize(kg.value)} кг`].filter(Boolean).join(', ') || 'още няма мерене',
    gradina: fee ? `такса до ${shortDate(fee.day!, today)}` : left ? `${left} за чантата` : 'дати, такси, чанта',
    spomeni: memories ? many(memories, 'спомен', 'спомена') : 'запиши първия',
    kontakti: people ? many(people, 'човек', 'души') : 'добави',
  }
}
