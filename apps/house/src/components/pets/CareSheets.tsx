'use client'

import { useState } from 'react'
import { Icon, type IconName } from '@/components/Icon'
import { CARE_LOOK, FOOD_LOOK, MEDICINE_LOOK, SCALE_LOOK } from '@/components/pets/care'
import { Chips, Field, Sheet, SheetForm, Tile, TwoLines } from '@/components/ui'
import { addDays, shortDate, todayIso } from '@/lib/dates'
import { CARE, careTitle, everyOptions, kilos, nextDue, readKilos, whenDue } from '@/lib/pets'
import { useStore } from '@/lib/store'
import { keysOf } from '@/lib/text'
import type { CareKind, Pet, PetCare, PetCourse } from '@/lib/types'
import { usePets } from '@/lib/usePets'

export type NewEntry = CareKind | 'medicine' | 'food' | 'weight'

/** The first step of the yellow button: what is being written. */
export function PickEntry({ pet, onPick, onClose }: { pet: Pet; onPick: (entry: NewEntry) => void; onClose: () => void }) {
  const tile = (entry: NewEntry, label: string, { icon, tint }: { icon: IconName; tint: string }) => (
    <button key={entry} onClick={() => onPick(entry)} className={`press flex min-h-[88px] flex-col justify-between rounded-[22px] p-3.5 text-left font-extrabold ${tint}`}>
      <Icon name={icon} size={28} weight={2} />
      {label}
    </button>
  )
  return (
    <Sheet title="Какво записваме?" onClose={onClose}>
      <div className="grid grid-cols-2 gap-2.5">
        {keysOf(CARE).slice(0, 3).map((k) => tile(k, CARE[k].label, CARE_LOOK[k]))}
        {tile('medicine', 'Лекарство', MEDICINE_LOOK)}
        {keysOf(CARE).slice(3).map((k) => tile(k, CARE[k].label, CARE_LOOK[k]))}
        {tile('food', 'Храна', FOOD_LOOK)}
        {pet.kind !== 'fish' && tile('weight', 'Килограми', SCALE_LOOK)}
      </div>
    </Sheet>
  )
}

const OTHER = ''
export function NewCareSheet({ pet, kind, onClose }: { pet: Pet; kind: CareKind; onClose: () => void }) {
  const { say } = useStore()
  const { saveCare } = usePets()
  const { label, names, every: usual, hint, soon } = CARE[kind]
  const [name, setName] = useState(names[0].name)
  const [own, setOwn] = useState('')
  const [on, setOn] = useState(todayIso())
  const [note, setNote] = useState('')
  const [every, setEvery] = useState(usual)
  const due = on && nextDue(on, every)
  const save = async () => {
    const title = name || careTitle(own)
    if (!title || !on || on > todayIso()) {
      say(title ? 'Избери деня, в който е станало.' : 'Напиши как се казва.')
      return false
    }
    return saveCare(pet.id, { kind, name: title, note: note.trim(), last_on: on, every_months: every, due: nextDue(on, every) })
  }
  return (
    <Sheet title={label} onClose={onClose}>
      <SheetForm save={save}>
        <Chips label="Какво" options={[...names.map((n) => ({ value: n.name, label: n.label })), { value: OTHER, label: 'Друго' }]} value={name} onPick={setName} />
        {name === OTHER && <Field label="Как се казва" autoFocus maxLength={80} value={own} onChange={(e) => setOwn(e.target.value)} />}
        <Field label="Кога" type="date" max={todayIso()} value={on} onChange={(e) => setOn(e.target.value)} />
        <Field label="Бележка" placeholder={hint} maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} />
        <Every value={every} onPick={setEvery} />
        {due && <p className="note">Следващото е на {shortDate(due)}. {soon}</p>}
      </SheetForm>
    </Sheet>
  )
}

const Every = ({ value, onPick }: { value: number; onPick: (value: number) => void }) => (
  <div className="grid gap-1.5">
    <span className="text-[15px] font-extrabold">Повтаря се</span>
    <Chips label="Повтаря се" options={everyOptions(value)} value={value} onPick={onPick} />
  </div>
)

/** One thing that is coming: marking it done today or on another day, and how often it is. */
export function CareSheet({ care, onClose }: { care: PetCare & { due: string }; onClose: () => void }) {
  const { edit, say } = useStore()
  const { giveCare, dropCare } = usePets()
  const [on, setOn] = useState('')
  const [note, setNote] = useState(care.note)
  const [due, setDue] = useState(care.due)
  const [every, setEvery] = useState(care.every_months)
  const repeat = (months: number) => {
    setEvery(months)
    setDue(nextDue(care.last_on, months) ?? care.due)
  }
  const changed = note.trim() !== care.note || due !== care.due || every !== care.every_months
  const now = { ...care, note: note.trim(), every_months: every }
  const given = async (day?: string) => {
    if (day && (day > todayIso() || day < care.last_on)) return say(`Избери ден между ${shortDate(care.last_on)} и днес.`)
    if (await giveCare(now, day)) onClose()
  }
  return (
    <Sheet title={care.name} onClose={onClose}>
      <div className="mb-4 flex items-center gap-3">
        <Tile {...CARE_LOOK[care.kind]} />
        <TwoLines title={whenDue(care.due)} note={`Последно: ${shortDate(care.last_on)}`} />
      </div>
      <button className="main-btn" onClick={() => void given()}>Готово днес</button>
      <div className="mt-4 grid gap-4">
        <div className="grid grid-cols-[1fr_auto] items-end gap-2.5">
          <Field label="Или беше на друг ден" type="date" max={todayIso()} min={care.last_on} value={on} onChange={(e) => setOn(e.target.value)} />
          <button disabled={!on} onClick={() => void given(on)} className="soft-btn h-[52px] px-4 disabled:opacity-50">Запиши</button>
        </div>
        <Every value={every} onPick={repeat} />
        <Field label="Следващото е на" type="date" required value={due} onChange={(e) => setDue(e.target.value)} />
        <Field label="Бележка" placeholder={CARE[care.kind].hint} maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} />
        {changed && due && <button className="soft-btn h-[52px]" onClick={() => void edit('pet_care', care.id, { note: note.trim(), due, every_months: every }).then((ok) => ok && onClose())}>Запази промените</button>}
        <p className="note">{care.kind === 'vaccine' || care.kind === 'visit' ? 'Напомня седмица по-рано и в самия ден, в 9 ч.' : 'Напомня в самия ден, в 9 ч.'}</p>
        <button className="delete-btn" onClick={() => void dropCare(care).then((ok) => ok && onClose())}>Махни този срок</button>
      </div>
    </Sheet>
  )
}

const TIMES = [1, 2, 3].map((value) => ({ value, label: String(value) }))
const DAYS = [5, 7, 10, 14, 30].map((value) => ({ value, label: String(value) }))
export function MedicineSheet({ pet, onClose }: { pet: Pet; onClose: () => void }) {
  const { add, me, say } = useStore()
  const [name, setName] = useState('')
  const [dose, setDose] = useState('')
  const [times, setTimes] = useState(2)
  const [days, setDays] = useState(7)
  const save = async () => {
    if (!name.trim()) {
      say('Напиши кое лекарство.')
      return false
    }
    const starts_on = todayIso()
    const title = careTitle(name)
    if (!(await add('pet_courses', { pet_id: pet.id, name: title, dose: dose.trim(), times, starts_on, ends_on: addDays(starts_on, days - 1) }))) return false
    await add('pet_log', { pet_id: pet.id, happened_on: starts_on, what: `${title}, за ${days} дни`, done_by: me })
    return true
  }
  return (
    <Sheet title="Лекарство" onClose={onClose}>
      <SheetForm save={save} label="Започни днес">
        <Field label="Кое" placeholder="например капки за уши" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="По колко" placeholder="например по 4 капки" maxLength={80} value={dose} onChange={(e) => setDose(e.target.value)} />
        <div className="grid gap-1.5"><span className="text-[15px] font-extrabold">Колко пъти на ден</span><Chips label="Колко пъти на ден" options={TIMES} value={times} onPick={setTimes} /></div>
        <div className="grid gap-1.5"><span className="text-[15px] font-extrabold">Колко дни</span><Chips label="Колко дни" options={DAYS} value={days} onPick={setDays} /></div>
      </SheetForm>
    </Sheet>
  )
}

export function StopSheet({ course, onClose }: { course: PetCourse; onClose: () => void }) {
  const { stopCourse } = usePets()
  return (
    <Sheet title={course.name} onClose={onClose}>
      <p>Дава се до {shortDate(course.ends_on)}. След това се скрива само.</p>
      <button className="delete-btn mt-4" onClick={() => void stopCourse(course).then((ok) => ok && onClose())}>Спри го сега</button>
    </Sheet>
  )
}

export function WeightSheet({ pet, onClose }: { pet: Pet; onClose: () => void }) {
  const { add, me, say } = useStore()
  const [value, setValue] = useState('')
  const [on, setOn] = useState(todayIso())
  const save = async () => {
    const kg = readKilos(value)
    if (!kg || !on || on > todayIso()) {
      say(kg ? 'Избери кога е мерено.' : 'Напиши килограмите с число, например 4,5.')
      return false
    }
    return !!(await add('pet_log', { pet_id: pet.id, happened_on: on, what: `${kilos(kg)} кг`, kg, done_by: me }))
  }
  return (
    <Sheet title="Килограми" onClose={onClose}>
      <SheetForm save={save}>
        <Field label="Колко тежи" inputMode="decimal" autoFocus placeholder="0,0" maxLength={8} value={value} onChange={(e) => setValue(e.target.value)} />
        <Field label="Кога" type="date" max={todayIso()} value={on} onChange={(e) => setOn(e.target.value)} />
      </SheetForm>
    </Sheet>
  )
}
