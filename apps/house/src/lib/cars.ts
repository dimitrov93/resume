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
/** What has to be paid or checked by a date. `short` is for the home page. */
export const carDates = (car: Car) => [
  { name: 'Винетка', short: 'Винетка', date: car.vignette_due },
  { name: 'Гражданска', short: 'Гражданска', date: car.insurance_due },
  { name: 'Технически преглед', short: 'Преглед', date: car.inspection_due },
]
/** From how many kilometres on the oil change is close. */
export const OIL_SOON = 1500
export const OIL_INTERVAL = 15000
