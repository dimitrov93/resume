import { isDate } from './dates.ts'
import { cleanPlate, cleanVin, isVin } from './plate.ts'
import type { Paint } from './types'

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
  insurance_until: string | null
  inspection_until: string | null
}

export const toHp = (kw: number) => Math.round(kw * 1.35962)

/** Only what was found, as the fields of the form for a car, so the rest of the form stays. */
export function toCarFields(r: CarReading) {
  const year = r.first_registered && isDate(r.first_registered) ? r.first_registered.slice(0, 4) : ''
  const model = [r.make, r.model].filter(Boolean).join(' ')
  const vin = cleanVin(r.vin ?? '')
  const litres = r.engine_cc && r.engine_cc > 0 ? (r.engine_cc / 1000).toFixed(1) : ''
  const all = {
    info: model && [model, year].filter(Boolean).join(', '),
    plate: cleanPlate(r.plate ?? ''),
    vin: isVin(vin) ? vin : '',
    engine: [litres, r.fuel && FUELS[r.fuel]].filter(Boolean).join(' '),
    power_hp: r.power_kw && r.power_kw > 0 ? String(toHp(r.power_kw)) : '',
    insurance_due: r.insurance_until && isDate(r.insurance_until) ? r.insurance_until : '',
    inspection_due: r.inspection_until && isDate(r.inspection_until) ? r.inspection_until : '',
  }
  return Object.fromEntries(Object.entries(all).filter(([, value]) => value)) as Partial<typeof all>
}
