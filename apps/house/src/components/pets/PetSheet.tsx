'use client'

import { useState } from 'react'
import { PetPicture } from '@/components/pets/PetPicture'
import { Chips, Field, Sheet, SheetForm } from '@/components/ui'
import { todayIso } from '@/lib/dates'
import { COATS, PETS, cleanChip, kilos, readKilos, showChip } from '@/lib/pets'
import { useStore } from '@/lib/store'
import { keysOf, optionsOf } from '@/lib/text'
import type { Pet } from '@/lib/types'

/** A new pet asks only for the main things; the rest is filled in later, on its page. */
export function PetSheet({ pet, onClose, onAdded }: { pet?: Pet; onClose: () => void; onAdded?: (id: string) => void }) {
  const { data, me, add, edit, say } = useStore()
  const [kind, setKind] = useState(pet?.kind ?? 'dog')
  const [coat, setCoat] = useState(pet?.coat ?? 'ginger')
  const [weight, setWeight] = useState('')
  const [f, setF] = useState({
    name: pet?.name ?? '',
    born: pet?.born ?? '',
    breed: pet?.breed ?? '',
    chip: showChip(pet?.chip ?? ''),
    food: pet?.food ?? '',
    allergy: pet?.allergy ?? '',
    vet: pet?.vet ?? '',
    vet_phone: pet?.vet_phone ?? '',
  })
  const bind = (key: keyof typeof f) => ({ value: f[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [key]: e.target.value }) })
  const save = async () => {
    const kg = weight.trim() ? readKilos(weight) : null
    if (!f.name.trim() || (weight.trim() && !kg)) {
      say(f.name.trim() ? 'Напиши килограмите с число, например 4,5.' : 'Напиши името.')
      return false
    }
    const row = { ...f, name: f.name.trim(), breed: f.breed.trim(), chip: cleanChip(f.chip), born: f.born || null, kind, coat }
    if (pet) return edit('pets', pet.id, row)
    const id = await add('pets', { ...row, position: Math.max(-1, ...data.pets.map((p) => p.position)) + 1 })
    if (!id) return false
    if (kg) await add('pet_log', { pet_id: id, happened_on: todayIso(), what: `${kilos(kg)} кг`, kg, done_by: me })
    onAdded?.(id)
    return true
  }
  return (
    <Sheet title={pet ? 'Данни' : 'Нов любимец'} onClose={onClose}>
      <SheetForm save={save}>
        <Chips label="Какво е" options={optionsOf(PETS)} value={kind} onPick={setKind} />
        <Field label="Име" placeholder="как се казва" maxLength={40} {...bind('name')} />
        <Field label="Роден ден, може и приблизително" type="date" max={todayIso()} {...bind('born')} />
        <Field label="Порода" placeholder="ако я знаеш" maxLength={60} {...bind('breed')} />
        {!pet && <Field label="Килограми" inputMode="decimal" placeholder="0,0" maxLength={8} value={weight} onChange={(e) => setWeight(e.target.value)} />}
        <div className="flex items-center gap-3">
          <PetPicture kind={kind} coat={coat} className="h-[92px] shrink-0" />
          <div role="group" aria-label="Цвят на рисунката" className="flex flex-wrap gap-2.5">
            {keysOf(COATS).map((c) => <button key={c} type="button" aria-label={COATS[c].label} aria-pressed={c === coat} onClick={() => setCoat(c)} style={{ background: COATS[c].hex }} className="press size-11 rounded-full border-3 border-white ring-2 ring-line aria-pressed:ring-3 aria-pressed:ring-pine" />)}
          </div>
        </div>
        {pet && (
          <>
            <Field label="Чип" inputMode="numeric" placeholder="15 цифри" maxLength={22} {...bind('chip')} />
            <Field label="Храна" placeholder="каква и по колко" maxLength={120} {...bind('food')} />
            <Field label="Алергии" maxLength={120} {...bind('allergy')} />
            <Field label="Ветеринар" maxLength={60} {...bind('vet')} />
            <Field label="Телефон на ветеринаря" type="tel" maxLength={30} {...bind('vet_phone')} />
          </>
        )}
      </SheetForm>
    </Sheet>
  )
}
