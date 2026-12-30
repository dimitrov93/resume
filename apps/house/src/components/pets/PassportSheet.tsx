'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { CARE_LOOK } from '@/components/pets/care'
import { PhotoPick } from '@/components/receipts/PhotoPick'
import { Field, Sheet, SheetForm, Tile } from '@/components/ui'
import { shortDate, todayIso } from '@/lib/dates'
import { foundCare, foundFacts, type FoundCare } from '@/lib/petPaper'
import { nextDue, showChip } from '@/lib/pets'
import { readPet } from '@/lib/readPet'
import { useStore } from '@/lib/store'
import type { Pet } from '@/lib/types'

type Found = { care: FoundCare[]; facts: ReturnType<typeof foundFacts> }

/** Reads the passport from photos; the person looks over what was read before it is saved. */
export function PassportSheet({ pet, onClose }: { pet: Pet; onClose: () => void }) {
  const { data, me, addMany, edit, say } = useStore()
  const [state, setState] = useState<'pick' | 'reading' | Found>('pick')
  const [problem, setProblem] = useState('')
  const read = async (files: File[]) => {
    setProblem('')
    setState('reading')
    const reading = await readPet(files)
    const found = typeof reading === 'string' ? null : { care: foundCare(reading), facts: foundFacts(reading, pet) }
    if (found && (found.care.length || Object.keys(found.facts).length)) return setState(found)
    setProblem(typeof reading === 'string' ? reading : 'Не намерих нищо ново за записване. Снимай страниците с ваксините.')
    setState('pick')
  }
  if (typeof state === 'string') {
    return (
      <Sheet key="pick" title="Снимай паспорта" onClose={onClose}>
        {problem && <p role="alert" className="mb-3 font-extrabold text-coral-ink">{problem}</p>}
        {state === 'reading' ? <p role="status" className="grid h-[56px] place-items-center font-extrabold text-pine"><span className="animate-pulse">Чета…</span></p> : <PhotoPick label="Снимай или избери" className="main-btn" onPick={(files) => void read(files)} />}
        <p className="note mt-3">Страниците с ваксините, обезпаразитяването и чипа, до 4 снимки. Страницата със собственика не е нужна: снимките се четат от Gemini на Google и не се пазят тук.</p>
      </Sheet>
    )
  }
  const { care, facts } = state
  const change = (i: number, next: FoundCare | null) => setState({ facts, care: next ? care.map((c, n) => (n === i ? next : c)) : care.filter((_, n) => n !== i) })
  const save = async () => {
    if (care.some((c) => !c.last_on || c.last_on > todayIso())) {
      say('Провери датите.')
      return false
    }
    // One that is already written with a later day stays as it is.
    const old = (c: FoundCare) => data.pet_care.find((o) => o.pet_id === pet.id && o.kind === c.kind && o.name === c.name)
    const fresh = care.filter((c) => (old(c)?.last_on ?? '') < c.last_on)
    const added = fresh.filter((c) => !old(c))
    if (added.length && !(await addMany('pet_care', added.map((c) => ({ ...c, pet_id: pet.id }))))) return false
    for (const c of fresh) {
      const known = old(c)
      if (known && !(await edit('pet_care', known.id, c))) return false
    }
    if (fresh.length && !(await addMany('pet_log', fresh.map((c) => ({ pet_id: pet.id, happened_on: c.last_on, what: c.name, kg: null, done_by: me }))))) return false
    return !Object.keys(facts).length || edit('pets', pet.id, facts)
  }
  return (
    <Sheet key="found" title="Прочетено от паспорта" onClose={onClose}>
      <SheetForm save={save} label="Запази всичко">
        <p className="note">Сравни датите с паспорта, преди да запазиш.</p>
        <ul className="grid gap-3">
          {care.map((c, i) => (
            <li key={c.kind + c.name} className="rounded-[22px] bg-ground p-3.5">
              <div className="mb-2.5 flex items-center gap-3">
                <Tile {...CARE_LOOK[c.kind]} />
                <span className="min-w-0 flex-1 font-extrabold break-words">{c.name}{c.due && <span className="note block font-semibold">следващото: {shortDate(c.due)}</span>}</span>
                <button type="button" aria-label={`Махни ${c.name}`} onClick={() => change(i, null)} className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-white"><Icon name="close" size={20} weight={2.6} /></button>
              </div>
              <Field label="На" type="date" required max={todayIso()} value={c.last_on} onChange={(e) => change(i, { ...c, last_on: e.target.value, due: e.target.value ? nextDue(e.target.value, c.every_months) : null })} />
            </li>
          ))}
        </ul>
        {facts.chip && <p><span className="text-soft">Чип </span><b>{showChip(facts.chip)}</b></p>}
        {facts.born && <p><span className="text-soft">Роден ден </span><b>{shortDate(facts.born)}</b></p>}
        {facts.breed && <p><span className="text-soft">Порода </span><b>{facts.breed}</b></p>}
      </SheetForm>
    </Sheet>
  )
}
