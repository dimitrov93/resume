import { addDays, isDate, todayIso } from './dates.ts'
import { keysOf } from './text.ts'
import { cleanPlate, cleanVin, isVin } from './plate.ts'
import type { Car, Paint } from './types'

const FUELS = { diesel: 'дизел', petrol: 'бензин', lpg: 'газ', cng: 'метан', hybrid: 'хибрид', electric: 'електрическа' }

/** What the AI reads from the papers; the same shape as in supabase/functions/read-car/prompt.ts. */
export type CarReading = {
  is_car_paper: boolean
  make: string | null
  model: string | null
  first_registered: string | null
  plate: string | null
  vin: string | null
  engine_cc: number | null
  power_kw: number | null
  fuel: keyof typeof FUELS | null
  paint: Paint | null
  color: string | null
  euro: string | null
  seats: number | null
  weight_kg: number | null
  max_weight_kg: number | null
  reg_number: string | null
  has_insurance: boolean
  insurance_until: string | null
  insurance_holes: Holes | null
  insurer: string | null
  policy_number: string | null
  sticker_number: string | null
  casco_until: string | null
  casco_insurer: string | null
  casco_number: string | null
  inspection_until: string | null
  inspection_km: number | null
}
/** What is punched out on the slip or the sticker of the insurance; the sticker has only a third of the month. */
export type Holes = { year: number | null; month: number | null; day: number | null; decade: number | null }

/** What is kept from the papers besides the main fields of the car; the texts are ready to be shown. */
export const PAPERS = {
  first_registered: 'Първа регистрация',
  color: 'Цвят по талон',
  euro: 'Еко категория',
  seats: 'Места',
  weight_kg: 'Собствено тегло, кг',
  max_weight_kg: 'Допустимо тегло, кг',
  reg_number: 'Номер на талона',
  insurer: 'Гражданска при',
  policy_number: 'Полица „Гражданска“',
  sticker_number: 'Стикер „Гражданска“',
  casco_insurer: 'Каско при',
  casco_number: 'Полица „Каско“',
}
/** What is shown with the date of an insurance. */
export const PAPERS_OF = {
  insurance_due: { insurer: 'Застраховател', policy_number: 'Полица', sticker_number: 'Стикер' },
  casco_due: { casco_insurer: 'Застраховател', casco_number: 'Полица' },
  inspection_due: {},
} satisfies Record<string, Partial<Record<keyof typeof PAPERS, string>>>
export type CarPapers = Partial<Record<keyof typeof PAPERS, string>>
/** What is from the registration certificate: all that is not of an insurance. */
export const TALON = keysOf(PAPERS).filter((key) => !Object.values(PAPERS_OF).some((of) => key in of))

export const toHp = (kw: number) => Math.round(kw * 1.35962)

const date = (d: string | null) => (d && isDate(d) ? d : '')
const two = (n: number) => String(n).padStart(2, '0')

/** The last day from the holes. The sticker shows only a third of the month: then it is the first day of it, so a reminder never comes too late. */
export function holesDate(h: Holes | null): { date: string; exact: boolean } | null {
  if (!h?.year || !h.month) return null
  const year = h.year < 100 ? 2000 + h.year : h.year
  const day = h.day ?? (h.decade && h.decade >= 1 && h.decade <= 3 ? h.decade * 10 - 9 : null)
  const found = day && date(`${year}-${two(h.month)}-${two(day)}`)
  // It is for a year at most, so a day much later was misread.
  return found && found <= addDays(todayIso(), 400) ? { date: found, exact: h.day !== null } : null
}

/** Only what was found, as the fields of the form for a car, so the rest of the form stays. */
export function toCarFields(r: CarReading) {
  const year = date(r.first_registered).slice(0, 4)
  const model = [r.make, r.model].filter(Boolean).join(' ')
  const vin = cleanVin(r.vin ?? '')
  const litres = r.engine_cc && r.engine_cc > 0 ? (r.engine_cc / 1000).toFixed(1) : ''
  const all = {
    info: model && [model, year].filter(Boolean).join(', '),
    plate: cleanPlate(r.plate ?? ''),
    vin: isVin(vin) ? vin : '',
    engine: [litres, r.fuel && FUELS[r.fuel]].filter(Boolean).join(' '),
    power_hp: r.power_kw && r.power_kw > 0 ? String(toHp(r.power_kw)) : '',
    insurance_due: date(r.insurance_until) || (holesDate(r.insurance_holes)?.date ?? ''),
    casco_due: date(r.casco_until),
    inspection_due: date(r.inspection_until),
    km: r.inspection_km && r.inspection_km > 0 ? String(Math.round(r.inspection_km)) : '',
  }
  return Object.fromEntries(Object.entries(all).filter(([, value]) => value)) as CarFields
}
export type CarFields = Partial<Record<'info' | 'plate' | 'vin' | 'engine' | 'power_hp' | 'insurance_due' | 'casco_due' | 'inspection_due' | 'km', string>>

/** Whether the end of the insurance is known only to a third of the month. */
export const isRough = (r: CarReading) => !date(r.insurance_until) && holesDate(r.insurance_holes)?.exact === false

/** The sticker must not take the place of an exact day that is in the same third of the month. */
export const isSameThird = (exact: string, rough: string) => exact.slice(0, 7) === rough.slice(0, 7) && Math.min(2, Math.floor((Number(exact.slice(8)) - 1) / 10)) === Math.floor((Number(rough.slice(8)) - 1) / 10)

export function toPapers(r: CarReading): CarPapers {
  const all = Object.keys(PAPERS).map((key) => {
    const value = r[key as keyof typeof PAPERS]
    if (key === 'first_registered') return [key, date(r.first_registered).split('-').reverse().join('.')]
    return [key, typeof value === 'number' ? (value > 0 ? String(value) : '') : (value ?? '').trim().slice(0, 60)]
  })
  return Object.fromEntries(all.filter(([, value]) => value))
}

/** What the papers add to what is already written. A name of the model or the engine that a person chose is better than the one on the paper. */
export function newFields(old: Record<keyof CarFields, string>, found: CarFields): CarFields {
  const keep = {
    info: (v: string) => !old.info.trim() || !old.info.toLowerCase().startsWith(v.split(',')[0].toLowerCase()),
    engine: () => !old.engine.trim(),
    km: (v: string) => Number(v) > Number(old.km.replace(/\D/g, '')),
  }
  return Object.fromEntries(Object.entries(found).filter(([key, v]) => (key in keep ? keep[key as keyof typeof keep](v) : v !== old[key as keyof CarFields]))) as CarFields
}

/** The car as the texts of its form. */
export const carTexts = (car: Pick<Car, keyof CarFields>) => ({
  info: car.info, plate: car.plate, vin: car.vin, engine: car.engine, power_hp: String(car.power_hp ?? ''), km: String(car.km ?? ''),
  insurance_due: car.insurance_due ?? '', casco_due: car.casco_due ?? '', inspection_due: car.inspection_due ?? '',
})
