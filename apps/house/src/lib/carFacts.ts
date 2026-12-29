import type { Car } from './types'

/** What the AI knows about a model with one engine; the same shape as in supabase/functions/car-facts/prompt.ts. */
export type FactsReading = {
  engine_code: string | null
  cylinders: string | null
  torque_nm: number | null
  gearbox: string | null
  drive: string | null
  acceleration_s: number | null
  top_speed_kmh: number | null
  consumption_l: number | null
  tank_l: number | null
  oil_l: number | null
  oil_spec: string | null
  timing: string | null
  tires: string[]
  weight_kg: number | null
  length_mm: number | null
  trunk_l: number | null
}
/** `for` says which car it is about, so it is asked for again when that changes. */
export type CarFacts = FactsReading & { for: string }

/** The model, the engine and the power, or null while one of them is missing. */
export const factsKey = (car: Pick<Car, 'info' | 'engine' | 'power_hp'>) => (car.info && car.engine && car.power_hp ? [car.info, car.engine, car.power_hp].join('|') : null)

/** The value with its unit; nothing when it can't be true for a car. */
const between = (n: number | null, low: number, high: number, unit: string) => (n !== null && n >= low && n <= high ? `${n.toLocaleString('bg-BG', { maximumFractionDigits: 1 })} ${unit}` : null)

/** Groups of named values to show; what is not known is left out. */
export function factGroups(f: FactsReading): { name: string; rows: [string, string][] }[] {
  const all: [string, [string, string | null][]][] = [
    ['Двигател и каране', [
      ['Код на двигателя', f.engine_code],
      ['Цилиндри', f.cylinders],
      ['Въртящ момент', between(f.torque_nm, 40, 2500, 'Нм')],
      ['Скоростна кутия', f.gearbox],
      ['Задвижване', f.drive],
      ['От 0 до 100', between(f.acceleration_s, 1.5, 40, 'сек')],
      ['Най-висока скорост', between(f.top_speed_kmh, 80, 450, 'км/ч')],
      ['Среден разход', between(f.consumption_l, 1, 40, 'л/100 км')],
    ]],
    ['Поддръжка', [
      ['Масло', f.oil_spec],
      ['Количество масло', between(f.oil_l, 1, 20, 'л')],
      ['Ангренаж', f.timing],
      ['Фабрични гуми', f.tires.slice(0, 3).join(', ')],
      ['Резервоар', between(f.tank_l, 10, 200, 'л')],
    ]],
    ['Размери', [
      ['Дължина', between(f.length_mm && f.length_mm / 1000, 2, 9, 'м')],
      ['Тегло', between(f.weight_kg, 500, 5000, 'кг')],
      ['Багажник', between(f.trunk_l, 30, 6000, 'л')],
    ]],
  ]
  return all.map(([name, rows]) => ({ name, rows: rows.filter((r): r is [string, string] => !!r[1]?.trim()) })).filter((g) => g.rows.length)
}
