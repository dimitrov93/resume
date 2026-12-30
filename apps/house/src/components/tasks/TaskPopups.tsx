'use client'

import { useState } from 'react'
import { Avatar } from '@/components/Avatar'
import { Icon, type IconName } from '@/components/Icon'
import { isForMe, PhoneNotes } from '@/components/tasks/PhoneNotes'
import { Wheel } from '@/components/tasks/Wheel'
import { closeAround, Popup } from '@/components/ui'
import { addMonths, monthTitle } from '@/lib/bills'
import { addDays, dueLabel, longToday, monthDays, readDay, todayIso } from '@/lib/dates'
import { cleanHours, isPast, nextHour } from '@/lib/remind'
import { useStore } from '@/lib/store'
import { optionsOf } from '@/lib/text'
import { LISTS, type ListId, type Repeat } from '@/lib/types'
import { usePush } from '@/lib/usePush'

const MOST_HOURS = 6
const pad = (n: number) => String(n).padStart(2, '0')
const HOURS = Array.from({ length: 24 }, (_, i) => pad(i))
const MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5))
export const EVERY: Record<Repeat, string> = { week: 'Всяка седмица', month: 'Всеки месец', quarter: 'На 3 месеца', half: 'На 6 месеца', year: 'Всяка година' }
const PLACES: Record<ListId, IconName> = { house: 'home', home: 'basket', cars: 'car' }

/** What was chosen counts only with the yellow button; anything else closes the window without a change. */
const Foot = ({ quiet = 'Отказ', onQuiet, yes, onYes }: { quiet?: string; onQuiet?: () => void; yes: string; onYes: () => void }) => (
  <div className={`grid gap-2.5 ${onQuiet ? 'grid-cols-[1.15fr_1fr]' : 'grid-cols-[1fr_1.5fr]'}`}>
    <button type="button" onClick={(e) => { onQuiet?.(); closeAround(e) }} className="press h-[52px] rounded-[18px] bg-ground font-extrabold">{quiet}</button>
    <button type="button" onClick={(e) => { onYes(); closeAround(e) }} className="press h-[52px] rounded-[18px] bg-sun font-black">{yes}</button>
  </div>
)

export function WhenPopup({ due: before, onPick, onClose }: { due: string | null; onPick: (due: string | null) => void; onClose: () => void }) {
  const today = todayIso()
  const [due, setDue] = useState(before)
  const [month, setMonth] = useState(`${(before ?? today).slice(0, 7)}-01`)
  const saturday = readDay('събота').due!
  const days: { value: string | null; label: string }[] = [
    { value: today, label: 'Днес' },
    { value: addDays(today, 1), label: 'Утре' },
    ...(saturday === addDays(today, 1) ? [] : [{ value: saturday, label: 'Събота' }]),
    { value: null, label: 'Без дата' },
  ]
  const isFirst = month.slice(0, 7) <= today.slice(0, 7)
  return (
    <Popup icon="calendar" tint="bg-mist text-pine" title="Кога?" note={due ? longToday(due) : 'Без определен ден'} onClose={onClose}>
      <div role="group" aria-label="Бърз избор" className="flex gap-1.5">
        {days.map((d) => (
          <button key={d.label} type="button" aria-pressed={d.value === due} onClick={() => { setDue(d.value); if (d.value) setMonth(`${d.value.slice(0, 7)}-01`) }} className="press h-11 flex-auto rounded-2xl bg-chip px-2 text-[16px] font-extrabold whitespace-nowrap aria-pressed:bg-pine aria-pressed:text-white">{d.label}</button>
        ))}
      </div>
      <div className="grid gap-1">
        <div className="flex items-center">
          <button type="button" aria-label="Предишен месец" disabled={isFirst} onClick={() => setMonth(addMonths(month, -1))} className="press grid size-11 place-items-center disabled:opacity-30"><Icon name="back" size={20} weight={2.8} /></button>
          <span aria-live="polite" className="flex-1 text-center font-black">{monthTitle(month)}</span>
          <button type="button" aria-label="Следващ месец" onClick={() => setMonth(addMonths(month, 1))} className="press grid size-11 place-items-center"><Icon name="back" size={20} weight={2.8} className="rotate-180" /></button>
        </div>
        <div aria-hidden className="grid grid-cols-7 text-center text-[14px] font-extrabold text-soft">{['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'нд'].map((d) => <span key={d}>{d}</span>)}</div>
        <div role="group" aria-label={monthTitle(month)} className="grid min-h-[252px] grid-cols-7 content-start justify-items-center">
          {monthDays(month).map((day, i) =>
            day ? (
              <button key={day} type="button" aria-label={longToday(day)} aria-pressed={day === due} disabled={day < today && day !== before} onClick={() => setDue(day)} className={`press h-[42px] w-full max-w-11 rounded-[15px] font-extrabold tabular-nums disabled:font-semibold disabled:text-edge aria-pressed:bg-pine aria-pressed:text-white ${day === today ? 'inset-ring-2 inset-ring-pine' : ''}`}>{Number(day.slice(8))}</button>
            ) : <span key={i} />,
          )}
        </div>
      </div>
      <Foot yes="Избери" onYes={() => onPick(due)} />
    </Popup>
  )
}

/** The hours at which the phone rings for a task. `due` is the day; `assignee` is null when it is for both. */
export function RemindPopup({ hours: before, due, assignee, onPick, onClose }: { hours: string[]; due: string; assignee: string | null; onPick: (hours: string[]) => void; onClose: () => void }) {
  const { me } = useStore()
  const phone = usePush()
  const [hours, setHours] = useState(() => (before.length ? before : [nextHour(due, [])]))
  const [at, setAt] = useState(0)
  const [hour, minute] = hours[at].split(':')
  // An hour set before may not be on five minutes.
  const [minutes] = useState(() => [...new Set([...MINUTES, ...hours.map((h) => h.slice(3))])].sort())
  const turn = (next: string) => setHours((old) => old.map((h, i) => (i === at ? next : h)))
  const save = () => {
    onPick(cleanHours(hours))
    // The phone asks for permission only right after a tap.
    if (isForMe(assignee, me) && phone.push?.phone === 'ready' && !phone.push.tasks) void phone.flip('tasks')
  }
  const wheels = `${at}-${hours.length}`
  return (
    <Popup icon="bell" tint="bg-honey-tint text-honey-ink" title="Кога да ти напомня?" note={dueLabel(due)} onClose={onClose}>
      <div className="relative flex h-[220px] items-center justify-center gap-1.5">
        <span aria-hidden className="absolute inset-x-6 top-[86px] h-12 rounded-[17px] bg-honey-tint" />
        <Wheel key={`h${wheels}`} label="Час" values={HOURS} value={hour} onPick={(h) => turn(`${h}:${minute}`)} />
        <span aria-hidden className="relative -mt-1 text-[30px] font-black text-honey-ink">:</span>
        <Wheel key={`m${wheels}`} label="Минути" values={minutes} value={minute} onPick={(m) => turn(`${hour}:${m}`)} />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {hours.map((h, i) => (
          <button key={i} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="press flex h-11 items-center gap-1.5 rounded-2xl bg-ground px-3.5 text-[16px] font-extrabold tabular-nums aria-pressed:bg-honey aria-pressed:text-honey-ink"><Icon name="bell" size={18} weight={2.6} />{h}</button>
        ))}
        {hours.length < MOST_HOURS && <button type="button" aria-label="Още един час" onClick={() => { setHours([...hours, nextHour(due, hours)]); setAt(hours.length) }} className="soft-btn flex h-11 items-center gap-1.5 px-3.5 text-[16px]"><Icon name="plus" size={18} weight={3} />Още час</button>}
        {hours.length > 1 && <button type="button" onClick={() => { setHours(hours.filter((_, i) => i !== at)); setAt(0) }} className="press h-11 rounded-2xl bg-coral-tint px-3.5 text-[16px] font-extrabold text-coral-ink">Махни часа</button>}
      </div>
      {hours.some((h) => isPast(due, h)) && <p className="note text-center">Избрал си час, който вече мина. За него няма да има напомняне.</p>}
      <PhoneNotes assignees={[assignee]} phone={phone} />
      <Foot quiet="Без напомняне" onQuiet={() => onPick([])} yes="Готово" onYes={save} />
    </Popup>
  )
}

export function WhoPopup({ assignee, onPick, onClose }: { assignee: string | null; onPick: (assignee: string | null) => void; onClose: () => void }) {
  const { data, me } = useStore()
  const members = [...data.members].sort((a) => (a.user_id === me ? -1 : 1))
  const people = [
    ...members.map((m) => ({ id: m.user_id as string | null, label: m.user_id === me ? 'Аз' : m.name, faces: [m] })),
    { id: null, label: 'Заедно', faces: members.slice(0, 3) },
  ]
  return (
    <Popup icon="people" tint="bg-sky-tint text-sky-ink" title="Кой ще го направи?" note="Докосни, за да избереш" onClose={onClose}>
      <div role="group" aria-label="Кой" className="grid grid-cols-2 gap-3">
        {people.map((p, i) => (
          <button key={p.label} type="button" aria-pressed={p.id === assignee} onClick={(e) => { onPick(p.id); closeAround(e) }} className={`press flex min-w-0 flex-col items-center justify-center gap-2.5 rounded-3xl bg-ground px-3 py-5 text-[19px] font-black aria-pressed:bg-mist aria-pressed:text-pine aria-pressed:inset-ring-3 aria-pressed:inset-ring-pine ${i === people.length - 1 && people.length % 2 ? 'col-span-2' : ''}`}>
            <span aria-hidden className="flex -space-x-5">{p.faces.map((m) => <span key={m.user_id} className="rounded-full ring-3 ring-white"><Avatar member={m} size={64} /></span>)}</span>
            <span className="w-full truncate">{p.label}</span>
          </button>
        ))}
      </div>
      <button type="button" onClick={closeAround} className="press h-[52px] rounded-[18px] bg-ground font-extrabold">Отказ</button>
    </Popup>
  )
}

export type More = { list: ListId; repeat: Repeat | null; note: string }
/** `products`: the list has some, which come back when it repeats. */
export function MorePopup({ value, products, onPick, onClose }: { value: More; products: boolean; onPick: (more: More) => void; onClose: () => void }) {
  const [more, setMore] = useState(value)
  const set = (part: Partial<More>) => setMore((old) => ({ ...old, ...part }))
  return (
    <Popup icon="dots" tint="bg-coral-tint text-coral-ink" title="Още подробности" onClose={onClose}>
      <div className="grid gap-2">
        <span className="text-[15px] leading-5 font-extrabold text-soft">Къде е</span>
        <div role="group" aria-label="Място" className="grid grid-cols-[1fr_1.25fr_1fr] gap-2">
          {optionsOf(LISTS).map((o) => (
            <button key={o.value} type="button" aria-pressed={o.value === more.list} onClick={() => set({ list: o.value })} className="press grid h-[84px] min-w-0 content-center justify-items-center gap-1.5 rounded-3xl bg-ground text-[15px] font-extrabold aria-pressed:bg-mist aria-pressed:text-pine aria-pressed:inset-ring-3 aria-pressed:inset-ring-pine"><Icon name={PLACES[o.value]} size={27} />{o.label}</button>
          ))}
        </div>
      </div>
      <div className="grid gap-2">
        <span className="text-[15px] leading-5 font-extrabold text-soft">Повтаря ли се</span>
        <div role="group" aria-label="Повтаря ли се" className="grid grid-cols-2 gap-2">
          {[{ value: null as Repeat | null, label: 'Не се повтаря' }, ...optionsOf(EVERY)].map((o) => (
            <button key={o.label} type="button" aria-pressed={o.value === more.repeat} onClick={() => set({ repeat: o.value })} className="press h-[46px] rounded-2xl bg-ground px-3 text-left text-[16px] font-extrabold aria-pressed:bg-pine aria-pressed:text-white">{o.label}</button>
          ))}
        </div>
        {products && more.repeat && <p className="note">Следващия път редовете са пак неотметнати, а продуктите влизат в Пазар ден по-рано.</p>}
      </div>
      <label className="grid gap-2">
        <span className="text-[15px] leading-5 font-extrabold text-soft">Бележка</span>
        <textarea rows={2} maxLength={300} value={more.note} onChange={(e) => set({ note: e.target.value })} placeholder="Например: ключът е при съседите" className="field h-[76px]! resize-none py-2.5 placeholder:text-soft" />
      </label>
      <Foot yes="Готово" onYes={() => onPick(more)} />
    </Popup>
  )
}
