'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { PetKinds } from '@/components/pets/PetKinds'
import { Petting } from '@/components/pets/Petting'
import { Place } from '@/components/pets/Places'
import { Field, NameField, Sheet, SheetForm } from '@/components/ui'
import { todayIso } from '@/lib/dates'
import { COATS, PETS, cleanChip, kilos, readKilos, showChip } from '@/lib/pets'
import { useStore } from '@/lib/store'
import type { Pet, PetKind } from '@/lib/types'

const Paws = () => <span aria-hidden className="paws">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} style={{ animationDelay: `${i * 0.14}s` }}><Icon name="paw" size={24} weight={2.6} /></span>)}</span>

/** First what it is, then the drawing in its own place and the data. A new pet asks only for the main things; the rest is filled in later, on its page. */
export function PetSheet({ pet, onClose, onAdded }: { pet?: Pet; onClose: () => void; onAdded?: (id: string) => void }) {
  const { data, me, add, edit, say } = useStore()
  const [kind, setKind] = useState(pet?.kind)
  const [picking, setPicking] = useState(!pet)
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
  const weighed = !pet && kind !== 'fish'
  const save = async () => {
    if (!kind) return false
    const kg = weighed && weight.trim() ? readKilos(weight) : null
    if (!f.name.trim() || (weighed && weight.trim() && !kg)) {
      say(f.name.trim() ? 'Напиши килограмите с число, например 4,5.' : 'Напиши името.')
      return false
    }
    const row = { ...f, name: f.name.trim(), breed: f.breed.trim(), chip: cleanChip(f.chip), born: f.born || null, kind, coat }
    if (pet) return edit('pets', pet.id, row)
    // The paws have the time to cross the button on a fast connection too.
    const [id] = await Promise.all([add('pets', { ...row, position: Math.max(-1, ...data.pets.map((p) => p.position)) + 1 }), new Promise((done) => setTimeout(done, 900))])
    if (!id) return false
    if (kg) void add('pet_log', { pet_id: id, happened_on: todayIso(), what: `${kilos(kg)} кг`, kg, done_by: me })
    say(`${row.name} вече е у дома!`)
    onAdded?.(id)
    return true
  }
  const { label, coats, place, breed } = PETS[kind ?? 'dog']
  const pick = (next: PetKind) => {
    if (next !== kind) setCoat(PETS[next].coats[0])
    // For "Друго" the breed says what the animal is.
    if (next !== kind && (next === 'other' || kind === 'other')) setF({ ...f, breed: '' })
    setKind(next)
    setPicking(false)
  }
  if (picking || !kind)
    return (
      <Sheet key="kinds" title={pet ? `Какво е ${pet.name}?` : 'Кой е новият?'} onClose={onClose}>
        <PetKinds onPick={pick} />
      </Sheet>
    )
  return (
    <Sheet
      key="facts"
      title={pet ? 'Данни' : 'Нов любимец'}
      onClose={onClose}
      end={<button type="button" onClick={() => setPicking(true)} className="press flex h-11 items-center gap-2 rounded-2xl bg-white px-3.5 text-[16px] font-extrabold text-pine"><Icon name="swap" size={22} />Друго животно</button>}
      stage={
        <>
          <Place of={place} />
          <div key={kind} className="pet-hop absolute inset-x-0 bottom-2 h-[190px]"><Petting kind={kind} coat={coat} className="absolute left-1/2 h-full -translate-x-1/2" /></div>
        </>
      }
    >
      <SheetForm save={save} label={pet ? undefined : 'Добави'} working={!pet && kind !== 'fish' ? <Paws /> : undefined}>
        <div role="group" aria-label={`Цвят, ${label.toLowerCase()}`} className="flex justify-center gap-2.5">
          {coats.map((c) => <button key={c} type="button" aria-label={COATS[c].label} aria-pressed={c === coat} onClick={() => setCoat(c)} style={{ background: COATS[c].hex }} className="press size-11 rounded-full border-3 border-white ring-2 ring-line aria-pressed:ring-3 aria-pressed:ring-pine" />)}
        </div>
        <NameField {...bind('name')} />
        {!pet && <p className="-mt-1.5 text-center text-[15px] text-soft">Само името е нужно. Другото може и по-късно.</p>}
        <Field label={kind === 'other' ? breed : `${breed}, ако знаеш`} placeholder={kind === 'other' ? 'например чинчила' : undefined} maxLength={60} {...bind('breed')} />
        <div className={weighed ? 'grid grid-cols-[3fr_2fr] gap-3' : 'grid'}>
          <Field label="Роден ден" type="date" max={todayIso()} {...bind('born')} />
          {weighed && <Field label="Килограми" inputMode="decimal" placeholder="0,0" maxLength={8} value={weight} onChange={(e) => setWeight(e.target.value)} />}
        </div>
        {pet && (
          <>
            <Field label="Чип" inputMode="numeric" placeholder="15 цифри" maxLength={22} {...bind('chip')} />
            <Field label="Хранене" placeholder="каква храна и по колко" maxLength={120} {...bind('food')} />
            <Field label="Алергии" maxLength={120} {...bind('allergy')} />
            <Field label="Ветеринар" maxLength={60} {...bind('vet')} />
            <Field label="Телефон на ветеринаря" type="tel" maxLength={30} {...bind('vet_phone')} />
          </>
        )}
      </SheetForm>
    </Sheet>
  )
}
