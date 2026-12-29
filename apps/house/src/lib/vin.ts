import { cleanVin, isVin } from './plate.ts'

/** The first characters of the makers that write the model year in the tenth one; the others in Europe put something else there. */
const WITH_YEAR = /^(WAU|WA1|WUA|TRU|WVW|WVG|WV1|WV2|TMB|VSS|WP0|WP1|W0L|W0V|YV1|TMA|U5Y|KMH|KNA|KNE|5YJ|LRW|XP7)/
const YEARS = 'ABCDEFGHJKLMNPRSTVWXY123456789'

/** The model year from a VIN, or null when this maker does not write it. The letters repeat every 30 years, so it is the last one that is not in the future. */
export function vinYear(vin: string, now = new Date().getFullYear()): number | null {
  const at = YEARS.indexOf(vin[9])
  if (!WITH_YEAR.test(vin) || at < 0) return null
  let year = 2010 + at
  while (year > now + 1) year -= 30
  return year
}

/** Volkswagen Group writes the model in characters 7 and 8, so these cars are known without asking anybody. */
const GROUP: Record<string, Record<string, string>> = {
  Audi: { '8X': 'A1', GB: 'A1', '8L': 'A3', '8P': 'A3', '8V': 'A3', '8Y': 'A3', '8D': 'A4 B5', '8K': 'A4 B8', '8W': 'A4 B9', '8T': 'A5', F5: 'A5', '4B': 'A6 C5', '4F': 'A6 C6', '4G': 'A6 C7', '4E': 'A8', '4H': 'A8', '8U': 'Q3', F3: 'Q3', '8R': 'Q5', FY: 'Q5', '4L': 'Q7', '4M': 'Q7', '8N': 'TT', '8J': 'TT' },
  Volkswagen: { '1J': 'Golf 4', '5K': 'Golf 6', AU: 'Golf 7', CD: 'Golf 8', '3B': 'Passat B5', '3C': 'Passat', '9N': 'Polo', '6R': 'Polo', AW: 'Polo', '5N': 'Tiguan', AD: 'Tiguan', '7L': 'Touareg', '7P': 'Touareg', '1T': 'Touran', '5T': 'Touran' },
  Skoda: { '1U': 'Octavia', '1Z': 'Octavia', '5E': 'Octavia', NX: 'Octavia', '6Y': 'Fabia', NJ: 'Fabia', '3U': 'Superb', '3T': 'Superb', '3V': 'Superb', '5L': 'Yeti', NS: 'Kodiaq', NU: 'Karoq' },
}
const MAKES: Record<string, string> = { WAU: 'Audi', TRU: 'Audi', WVW: 'Volkswagen', WVG: 'Volkswagen', TMB: 'Skoda' }

/** "Audi A6 C7" from the VIN alone, or null when its code is not in the table. */
export function knownCar(vin: string): { make: string; model: string; generation: string | null } | null {
  const make = MAKES[vin.slice(0, 3)]
  const found = make && GROUP[make][vin.slice(6, 8)]
  if (!found) return null
  const [model, generation = null] = found.split(' ')
  // "Golf 6" is how people call the car itself; "C7" is only a detail.
  return generation && /^\d$/.test(generation) ? { make, model: found, generation: null } : { make, model, generation }
}

/** What the AI knows about the start of a VIN; the same shape as in supabase/functions/read-vin/prompt.ts. */
export type VinReading = {
  make: string | null
  model: string | null
  generation: string | null
  engines: Engine[]
}
export type Engine = { name: string; power_hp: number }

export const engineLabel = (e: Engine) => `${e.name}, ${e.power_hp} к.с.`

/** "Audi A6, 2012, C7" and the engines to choose from; null when the model is not known. */
export function toVinCar(reading: VinReading, vin: string) {
  if (!reading.make || !reading.model) return null
  const model = reading.model.startsWith(reading.make) ? reading.model : `${reading.make} ${reading.model}`
  const engines = reading.engines
    .map(({ name, power_hp }) => ({ name: name.trim().slice(0, 60), power_hp: Math.round(power_hp) }))
    .filter((e, i, all) => e.name && e.power_hp > 0 && all.findIndex((o) => engineLabel(o) === engineLabel(e)) === i)
  // "Clio III" of a Clio is "III".
  const generation = reading.generation?.replace(reading.model, '').trim()
  return { info: [model, vinYear(vin), generation].filter(Boolean).join(', '), engines }
}
export type VinCar = NonNullable<ReturnType<typeof toVinCar>>

/** The VIN when it is whole, or null. */
export const wholeVin = (text: string) => (isVin(cleanVin(text)) ? cleanVin(text) : null)
