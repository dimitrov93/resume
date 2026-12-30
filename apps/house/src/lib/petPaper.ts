import { isDate, todayIso } from './dates.ts'
import { CARE, careTitle, cleanChip, nextDue } from './pets.ts'
import type { CareKind, Pet, PetCare, PetKind } from './types'

/** What the AI reads from the passport; the same shape as in supabase/functions/read-pet/prompt.ts. */
export type PetReading = {
  is_pet_paper: boolean
  kind: PetKind | null
  breed: string | null
  born: string | null
  chip: string | null
  given: { what: 'rabies' | 'combined' | 'other_vaccine' | 'worms' | 'ticks_drops' | 'ticks_pill'; product: string | null; on: string | null; until: string | null }[]
}
/** One thing from the passport, ready to become `PetCare`. */
export type FoundCare = Pick<PetCare, 'kind' | 'name' | 'note' | 'last_on' | 'every_months' | 'due'>

const WHAT: Record<PetReading['given'][number]['what'], { kind: CareKind; name: string }> = {
  rabies: { kind: 'vaccine', name: 'Ваксина бяс' },
  combined: { kind: 'vaccine', name: 'Комбинирана ваксина' },
  other_vaccine: { kind: 'vaccine', name: 'Друга ваксина' },
  worms: { kind: 'pill', name: 'Хапче за глисти' },
  ticks_drops: { kind: 'drops', name: 'Капки за бълхи и кърлежи' },
  ticks_pill: { kind: 'pill', name: 'Хапче за бълхи и кърлежи' },
}

/** The last time of each thing. A day that is not a real one or has not come yet was read wrong, so it is left out. */
export function foundCare(r: PetReading, today = todayIso()): FoundCare[] {
  const last = new Map<string, FoundCare>()
  for (const g of r.given) {
    if (!g.on || !isDate(g.on) || g.on > today) continue
    const { kind, name: usual } = WHAT[g.what]
    const product = (g.product ?? '').trim().slice(0, 80)
    const name = g.what === 'other_vaccine' && product ? careTitle(product) : usual
    const every = CARE[kind].every
    if ((last.get(name)?.last_on ?? '') >= g.on) continue
    last.set(name, { kind, name, note: name === product ? '' : product, last_on: g.on, every_months: every, due: g.until && isDate(g.until) && g.until > g.on ? g.until : nextDue(g.on, every) })
  }
  return [...last.values()]
}

/** What the passport says about the pet itself, only where nothing is written yet. */
export function foundFacts(r: PetReading, pet: Pet, today = todayIso()): Partial<Pick<Pet, 'chip' | 'born' | 'breed'>> {
  const chip = cleanChip(r.chip ?? '')
  return {
    ...(!pet.chip && chip.length === 15 && { chip }),
    ...(!pet.born && r.born && isDate(r.born) && r.born <= today && { born: r.born }),
    ...(!pet.breed && r.breed?.trim() && { breed: r.breed.trim().slice(0, 60) }),
  }
}
