import { daysUntil } from './dates.ts'
import type { Car, Paint } from './types'

export const PAINTS: Record<Paint, { label: string; hex: string }> = {
  light: { label: 'Светла', hex: '#e3eeea' },
  dark: { label: 'Тъмна', hex: '#5d6f6b' },
  red: { label: 'Червена', hex: '#e5533d' },
  blue: { label: 'Синя', hex: '#5b9bd5' },
  amber: { label: 'Жълта', hex: '#f5b82e' },
}

export const km = (n: number) => n.toLocaleString('bg-BG')
/** Reads "123 456 км"; null when there are no digits. */
export const readKm = (s: string) => {
  const digits = s.replace(/\D/g, '')
  return digits ? Number(digits) : null
}
export const carUrl = (id: string) => `/dom/garazh?kola=${id}`
/** The year, written after the model: "Audi A6, 2012". */
export const yearOf = (car: Pick<Car, 'info'>) => car.info.match(/\b(?:19|20)\d\d\b/)?.[0] ?? ''
/** What has to be paid or checked by a date. `short` is for the home page. */
export const carDates = (car: Car) => [
  { key: 'vignette_due' as const, name: 'Винетка', short: 'Винетка', date: car.vignette_found === false ? null : car.vignette_due },
  { key: 'insurance_due' as const, name: 'Гражданска', short: 'Гражданска', date: car.insurance_due },
  ...(car.casco_due || car.papers.casco_insurer || car.papers.casco_number ? [{ key: 'casco_due' as const, name: 'Каско', short: 'Каско', date: car.casco_due }] : []),
  { key: 'inspection_due' as const, name: 'Технически преглед', short: 'Преглед', date: car.inspection_due },
]
/** From how many days on a date of a car stands out. */
export const SOON = 30
/** How far a date is, as a sentence. */
export function leftWords(date: string, today?: string) {
  const n = daysUntil(date, today)
  if (n === 0) return 'Изтича днес'
  if (n === 1) return 'Изтича утре'
  if (n === -1) return 'Изтече вчера'
  return n > 0 ? `Още ${n} дни` : `Изтече преди ${-n} дни`
}
/** The official checks ask for a code from a picture, so only a person can do them. */
export const CHECKS = {
  insurance_due: { by: 'Гаранционния фонд', url: 'https://www2.guaranteefund.org/bg/%D0%B8%D0%BD%D1%84%D0%BE%D1%80%D0%BC%D0%B0%D1%86%D0%B8%D0%BE%D0%BD%D0%B5%D0%BD-%D1%86%D0%B5%D0%BD%D1%82%D1%8A%D1%80-%D0%B8-%D1%81%D0%BF%D1%80%D0%B0%D0%B2%D0%BA%D0%B8/%D1%83%D1%81%D0%BB%D1%83%D0%B3%D0%B8/%D0%BF%D1%80%D0%BE%D0%B2%D0%B5%D1%80%D0%BA%D0%B0-%D0%B7%D0%B0-%D0%B2%D0%B0%D0%BB%D0%B8%D0%B4%D0%BD%D0%B0-%D0%B7%D0%B0%D1%81%D1%82%D1%80%D0%B0%D1%85%D0%BE%D0%B2%D0%BA%D0%B0-%D0%B3%D1%80a%D0%B6%D0%B4a%D0%BD%D1%81%D0%BAa-%D0%BE%D1%82%D0%B3%D0%BE%D0%B2%D0%BE%D1%80%D0%BD%D0%BE%D1%81%D1%82-%D0%BD%D0%B0-%D0%B0%D0%B2%D1%82%D0%BE%D0%BC%D0%BE%D0%B1%D0%B8%D0%BB%D0%B8%D1%81%D1%82%D0%B8%D1%82%D0%B5' },
  inspection_due: { by: 'ИААА', url: 'https://rta.government.bg/services/check-inspection/index.html' },
}
/** The dates that are on papers. */
export type Due = keyof typeof CHECKS | 'casco_due'
/** From how many kilometres on the oil change is close. */
export const OIL_SOON = 1500
export const OIL_INTERVAL = 15000
