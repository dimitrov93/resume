'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { VACCINE_LOOK } from '@/components/kids/look'
import { BellNote, Group, KidPick } from '@/components/kids/parts'
import { Field, Sheet, SheetForm, Tile, TwoLines } from '@/components/ui'
import { addDays, shortDate, todayIso } from '@/lib/dates'
import { BLOODS, VACCINES, itemsOf, kidAge, lastFirst, readSize, showBlood, showSize, titled, vaccineTime } from '@/lib/kids'
import { useStore } from '@/lib/store'
import { cap } from '@/lib/text'
import type { Kid, KidItem } from '@/lib/types'
import { useKids } from '@/lib/useKids'

/** What a doctor asks first, big enough to be shown. */
export function EmergencySheet({ kid, onEdit, onClose }: { kid: Kid; onEdit: () => void; onClose: () => void }) {
  const doctor = itemsOf(useStore().data.kid_items, kid.id, 'person').find((p) => p.data.role === 'doctor' && p.data.phone)
  return (
    <Sheet title={[kid.name, kid.born && kidAge(kid.born)].filter(Boolean).join(', ')} onClose={onClose} end={<button aria-label="Промени" onClick={onEdit} className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-ground text-pine"><Icon name="pencil" size={22} /></button>}>
      <div className="-mx-5 -mb-[calc(env(safe-area-inset-bottom)+24px)] grid gap-3 bg-[#b23a26] px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+24px)]">
        {kid.blood ? <p className="flex items-center gap-4 text-white"><b className="text-[84px] leading-[84px] font-black tracking-tight">{showBlood(kid.blood)}</b>Кръвна група</p> : <button onClick={onEdit} className="press h-[52px] rounded-2xl bg-white font-extrabold text-coral-ink">Запиши кръвната група</button>}
        {kid.allergies.map((a, i) => (
          <div key={i} className="rounded-[22px] bg-white px-4 py-3">
            <span className="note">Алергия</span>
            <b className="block text-[22px] leading-7 font-black break-words text-coral-ink">{a.name}</b>
            {a.signs && <p>{cap(a.signs)}</p>}
            {a.help && <p className="mt-1 font-extrabold">{a.help}</p>}
          </div>
        ))}
        {!kid.allergies.length && <p className="rounded-[22px] bg-white px-4 py-3">Няма записани алергии.</p>}
        <div className={`grid gap-2.5 ${doctor ? 'grid-cols-2' : ''}`}>
          {doctor && <a href={`tel:${doctor.data.phone!.replace(/[^\d+]/g, '')}`} className="press grid min-h-[60px] place-items-center rounded-2xl bg-white px-2 py-1.5 text-center text-[15px] leading-[19px] font-extrabold text-coral-ink"><span className="min-w-0 break-words">{doctor.title}<br />личен лекар</span></a>}
          <a href="tel:112" className="press grid min-h-[60px] place-items-center rounded-2xl bg-sun text-[24px] font-black">112</a>
        </div>
      </div>
    </Sheet>
  )
}

export function EmergencyForm({ kid, onClose }: { kid: Kid; onClose: () => void }) {
  const { edit } = useStore()
  const [blood, setBlood] = useState(kid.blood)
  const [list, setList] = useState(kid.allergies)
  const [next, setNext] = useState({ name: '', signs: '', help: '' })
  const bind = (key: keyof typeof next) => ({ value: next[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setNext({ ...next, [key]: e.target.value }) })
  const all = () => (next.name.trim() ? [...list, { name: cap(next.name.trim()), signs: next.signs.trim(), help: next.help.trim() }] : list)
  return (
    <Sheet title="Спешна карта" onClose={onClose}>
      <SheetForm save={() => edit('kids', kid.id, { blood, allergies: all() })}>
        <Group label="Кръвна група" className="grid grid-cols-4 gap-2">
          {BLOODS.map((b) => <button key={b} type="button" aria-pressed={blood === b} onClick={() => setBlood(blood === b ? '' : b)} className="press h-[52px] rounded-[17px] bg-chip text-[19px] font-black aria-pressed:bg-pine aria-pressed:text-white">{showBlood(b)}</button>)}
        </Group>
        <p className="note">Ако не я знаете, оставете я празна. Пише я в изследването от лабораторията.</p>
        {list.length > 0 && (
          <Group label="Алергии">
            {list.map((a, i) => <div key={i} className="flex min-h-14 items-center gap-3"><TwoLines title={a.name} note={a.signs} /><button type="button" aria-label={`Махни ${a.name}`} onClick={() => setList(list.filter((_, n) => n !== i))} className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-ground"><Icon name="close" size={18} /></button></div>)}
          </Group>
        )}
        <Field label="Нова алергия" placeholder="например ягоди" maxLength={60} {...bind('name')} />
        {next.name.trim() && (
          <>
            <Field label="Какво се случва" placeholder="обрив, подуване, кашлица" maxLength={120} {...bind('signs')} />
            <Field label="Какво правим" placeholder="къде е лекарството, на кого се звъни" maxLength={160} {...bind('help')} />
            <button type="button" className="soft-btn h-[52px]" onClick={() => { setList(all()); setNext({ name: '', signs: '', help: '' }) }}>Добави и друга</button>
          </>
        )}
      </SheetForm>
    </Sheet>
  )
}

export function MedicineForm({ kid: first, onClose }: { kid: string; onClose: () => void }) {
  const { add, say } = useStore()
  const [kid, setKid] = useState(first)
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [hours, setHours] = useState(['08:00', '20:00'])
  const [days, setDays] = useState('7')
  const save = async () => {
    const n = Number(days)
    const wrong = !title.trim() ? 'Напиши кое лекарство.' : !(Number.isInteger(n) && n > 0 && n < 366) ? 'Напиши за колко дни е.' : hours.some((h) => !h) ? 'Избери часовете.' : ''
    if (wrong) {
      say(wrong)
      return false
    }
    const day = todayIso()
    return !!(await add('kid_items', { kid_id: kid, kind: 'course', title: titled(title), note: note.trim(), day, until: addDays(day, n - 1), hours: [...new Set(hours)].sort() }))
  }
  return (
    <Sheet title="Лекарство" onClose={onClose}>
      <SheetForm save={save} label="Започни днес">
        <KidPick value={kid} onPick={(id) => id && setKid(id)} />
        <Field label="Кое" placeholder="например сироп за кашлица" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
        <Field label="По колко" placeholder="както е казал лекарят" maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} />
        <Group label="В колко часа" className="grid gap-2">
          {hours.map((h, i) => (
            <div key={i} className="flex gap-2">
              <input type="time" aria-label={`Час ${i + 1}`} value={h} onChange={(e) => setHours(hours.map((o, n) => (n === i ? e.target.value : o)))} className="field min-w-0 flex-1" />
              {hours.length > 1 && <button type="button" aria-label="Махни часа" onClick={() => setHours(hours.filter((_, n) => n !== i))} className="soft-btn grid size-[52px] shrink-0 place-items-center"><Icon name="close" size={18} /></button>}
            </div>
          ))}
          {hours.length < 6 && <button type="button" className="min-h-11 text-left font-extrabold text-pine" onClick={() => setHours([...hours, '14:00'])}>Още един час</button>}
        </Group>
        <Field label="Колко дни" inputMode="numeric" maxLength={3} value={days} onChange={(e) => setDays(e.target.value)} />
        <BellNote>Известие във всеки час, ако още не е дадено</BellNote>
      </SheetForm>
    </Sheet>
  )
}

export function StopSheet({ item, onClose }: { item: KidItem; onClose: () => void }) {
  const { stopCourse, dropItem } = useKids()
  const over = item.until! < todayIso()
  const done = (act: typeof stopCourse) => (e: React.MouseEvent<HTMLElement>) => {
    const dialog = e.currentTarget.closest('dialog')
    void act(item).then((ok) => ok && dialog?.close())
  }
  return (
    <Sheet title={item.title} onClose={onClose}>
      <p>{over ? `От ${shortDate(item.day!)} до ${shortDate(item.until!)}.` : `Дава се до ${shortDate(item.until!)}. След това остава само при миналите.`}</p>
      {!over && item.day! < todayIso() && <button className="soft-btn mt-4 h-[52px] w-full" onClick={done(stopCourse)}>Спри го сега</button>}
      <button className="delete-btn mt-3" onClick={done(dropItem)}>Изтрий го</button>
    </Sheet>
  )
}

/** One vaccine of the calendar: the day it was given, or an appointment for it. */
export function VaccineSheet({ kid, code, onBook, onClose }: { kid: Kid; code: string; onBook: () => void; onClose: () => void }) {
  const { edit, say } = useStore()
  const vaccine = VACCINES.find((v) => v.key === code)!
  const given = kid.vaccines[code]
  const isGiven = given !== undefined
  const [day, setDay] = useState(given || (isGiven ? '' : todayIso()))
  const save = async () => {
    if (day > todayIso() || (!!kid.born && !!day && day < kid.born)) {
      say('Избери ден от раждането до днес.')
      return false
    }
    return edit('kids', kid.id, { vaccines: { ...kid.vaccines, [code]: day } })
  }
  const undo = (e: React.MouseEvent<HTMLElement>) => {
    const el = e.currentTarget
    const left = Object.fromEntries(Object.entries(kid.vaccines).filter(([k]) => k !== code))
    void edit('kids', kid.id, { vaccines: left }).then((ok) => ok && el.closest('dialog')?.close())
  }
  return (
    <Sheet title={vaccine.name} onClose={onClose}>
      <div className="mb-4 flex items-center gap-3">
        <Tile {...VACCINE_LOOK} />
        <TwoLines title={cap(vaccine.when)} note={isGiven ? (given ? `сложена на ${shortDate(given)}` : 'сложена') : vaccineTime(kid.born!, vaccine).text} />
      </div>
      <SheetForm save={save} label={isGiven ? 'Запази' : 'Сложена е'}>
        <Field label="Кога е сложена" type="date" max={todayIso()} value={day} onChange={(e) => setDay(e.target.value)} />
      </SheetForm>
      {isGiven ? <button className="delete-btn mt-3" onClick={undo}>Още не е сложена</button> : <button className="soft-btn mt-3 h-[52px] w-full" onClick={onBook}>Запиши час при лекаря</button>}
    </Sheet>
  )
}

export function MeasureForm({ kid: first, onClose }: { kid: string; onClose: () => void }) {
  const { add, say } = useStore()
  const [kid, setKid] = useState(first)
  const [cm, setCm] = useState('')
  const [kg, setKg] = useState('')
  const [day, setDay] = useState(todayIso())
  const save = async () => {
    const [tall, heavy] = [readSize(cm, 230), readSize(kg, 250)]
    const wrong = (cm.trim() && !tall) || (kg.trim() && !heavy) || (!tall && !heavy) ? 'Напиши го с число, например 112,5.' : !day || day > todayIso() ? 'Избери кога е мерено.' : ''
    if (wrong) {
      say(wrong)
      return false
    }
    return !!(await add('kid_items', { kid_id: kid, kind: 'measure', title: [tall && `${showSize(tall)} см`, heavy && `${showSize(heavy)} кг`].filter(Boolean).join(', '), day, data: { cm: tall, kg: heavy } }))
  }
  return (
    <Sheet title="Мерене" onClose={onClose}>
      <SheetForm save={save}>
        <KidPick value={kid} onPick={(id) => id && setKid(id)} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Ръст в см" inputMode="decimal" placeholder="0" maxLength={6} value={cm} onChange={(e) => setCm(e.target.value)} />
          <Field label="Килограми" inputMode="decimal" placeholder="0,0" maxLength={6} value={kg} onChange={(e) => setKg(e.target.value)} />
        </div>
        <Field label="Кога" type="date" max={todayIso()} value={day} onChange={(e) => setDay(e.target.value)} />
      </SheetForm>
    </Sheet>
  )
}

/** Every measurement, to take out a wrong one. */
export function MeasuresSheet({ kid, onClose }: { kid: Kid; onClose: () => void }) {
  const list = lastFirst(itemsOf(useStore().data.kid_items, kid.id, 'measure'))
  const { dropItem } = useKids()
  return (
    <Sheet title="Мерения" onClose={onClose}>
      <ul>
        {list.map((m) => (
          <li key={m.id} className="flex min-h-14 items-center gap-3">
            <TwoLines title={m.title} note={shortDate(m.day!)} />
            <button aria-label={`Изтрий: ${m.title}`} onClick={() => void dropItem(m)} className="press -mr-2 grid size-11 shrink-0 place-items-center text-soft"><Icon name="close" size={18} /></button>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}

export function SizesForm({ kid, onClose }: { kid: Kid; onClose: () => void }) {
  const { edit } = useStore()
  const [f, setF] = useState({ clothes: '', shoes: '', hat: '', ...kid.sizes })
  const bind = (key: keyof typeof f) => ({ value: f[key], maxLength: 12, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [key]: e.target.value }) })
  return (
    <Sheet title="Размери" onClose={onClose}>
      <SheetForm save={() => edit('kids', kid.id, { sizes: { clothes: f.clothes.trim(), shoes: f.shoes.trim(), hat: f.hat.trim() } })}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Дрехи" {...bind('clothes')} />
          <Field label="Обувки" inputMode="decimal" {...bind('shoes')} />
        </div>
        <Field label="Шапка" {...bind('hat')} />
      </SheetForm>
    </Sheet>
  )
}
