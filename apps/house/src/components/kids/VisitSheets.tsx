'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Face } from '@/components/kids/KidPicture'
import { BellNote, Dropdown, KidPick, PhoneButton, WhoPick, useWhere } from '@/components/kids/parts'
import { Area, Field, Sheet, SheetForm, Tick, TwoLines } from '@/components/ui'
import { shortDate, weekday } from '@/lib/dates'
import { DOCTORS, hm } from '@/lib/kids'
import { useStore } from '@/lib/store'
import { cap } from '@/lib/text'
import type { Kid, KidItem } from '@/lib/types'
import { useKids } from '@/lib/useKids'

/** An appointment: which doctor, when and who goes. */
export function VisitForm({ item, kid: first, why: reason = '', onClose }: { item?: KidItem; kid: string; why?: string; onClose: () => void }) {
  const { data, add, edit, me, say } = useStore()
  const { dropItem } = useKids()
  const own = data.kid_items.find((i) => i.kind === 'person' && i.data.role === 'doctor' && (!i.kid_id || i.kid_id === first))
  const [kid, setKid] = useState(item?.kid_id ?? first)
  const [title, setTitle] = useState(item?.title ?? DOCTORS[0])
  const [day, setDay] = useState(item?.day ?? '')
  const [at, setAt] = useState(item?.at?.slice(0, 5) ?? '10:00')
  const [who, setWho] = useState(item?.who ?? me)
  const [f, setF] = useState({ why: item?.data.why ?? reason, place: item?.data.place ?? (reason ? (own?.title ?? '') : ''), phone: item?.data.phone ?? (reason ? (own?.data.phone ?? '') : '') })
  const bind = (key: keyof typeof f) => ({ value: f[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [key]: e.target.value }) })
  const save = async () => {
    if (!day || !at) {
      say(day ? 'Избери часа.' : 'Избери датата.')
      return false
    }
    const row = { kid_id: kid, title, day, at, who, data: { ...item?.data, why: f.why.trim(), place: f.place.trim(), phone: f.phone.trim() } }
    return item ? edit('kid_items', item.id, row) : !!(await add('kid_items', { ...row, kind: 'visit' }))
  }
  return (
    <Sheet title={item ? 'Промени часа' : 'Час при лекар'} onClose={onClose}>
      <SheetForm save={save}>
        {!item && <KidPick value={kid} onPick={(id) => id && setKid(id)} />}
        <Dropdown label="Какъв лекар" value={title} options={[...new Set([...DOCTORS, title])].map((d) => ({ value: d, label: d }))} onPick={setTitle} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Дата" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
          <Field label="Час" type="time" value={at} onChange={(e) => setAt(e.target.value)} />
        </div>
        <Field label="За какво" placeholder="преглед, кашлица, ваксина" maxLength={120} {...bind('why')} />
        <Field label="При кого и къде" placeholder="името, кабинетът" maxLength={80} {...bind('place')} />
        <Field label="Телефон" type="tel" maxLength={30} {...bind('phone')} />
        <WhoPick label="Кой води" value={who} onPick={setWho} nobody="Не е решено" />
      </SheetForm>
      {item && <button className="delete-btn mt-3" onClick={(e) => { const el = e.currentTarget; void dropItem(item).then((ok) => ok && el.closest('dialog')?.close()) }}>Изтрий часа</button>}
    </Sheet>
  )
}

/** Before the visit: what to ask. After it: what the doctor said. */
export function VisitSheet({ item, kid, onEdit, onClose }: { item: KidItem; kid: Kid; onEdit: () => void; onClose: () => void }) {
  const { edit } = useStore()
  const where = useWhere()
  const [said, setSaid] = useState(item.note)
  const [text, setText] = useState('')
  const questions = item.data.questions ?? []
  const saveQuestions = (next: typeof questions) => edit('kid_items', item.id, { data: { ...item.data, questions: next } })
  const add = () => {
    if (!text.trim()) return
    void saveQuestions([...questions, { text: cap(text.trim()), asked: false }])
    setText('')
  }
  const place = item.data.place || item.data.phone
  return (
    <Sheet title={item.title} onClose={onClose} end={<button aria-label="Промени" onClick={onEdit} className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-ground text-pine"><Icon name="pencil" size={22} /></button>}>
      <div className="mb-4 grid gap-3">
        <div className="flex items-center gap-3">
          <Face kid={kid} size={44} />
          <TwoLines title={`${cap(weekday(item.day!))}, ${shortDate(item.day!)}, ${hm(item.at!)}`} note={[kid.name, item.data.why].filter(Boolean).join(', ')} />
        </div>
        {place && <div className="flex items-center gap-3"><TwoLines title={item.data.place || 'Телефон'} note={item.data.phone} /><PhoneButton item={item} /></div>}
        {!item.done && (
          <div>
            <h2 className="mt-1">Да не забравим да питаме</h2>
            <ul>
              {questions.map((q, i) => (
                <li key={i} className="flex items-center gap-1">
                  <button aria-pressed={q.asked} onClick={() => void saveQuestions(questions.map((o, n) => (n === i ? { ...o, asked: !o.asked } : o)))} className="press flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left"><Tick on={q.asked} small /><span className={`min-w-0 break-words ${q.asked ? 'text-soft line-through' : ''}`}>{q.text}</span></button>
                  <button aria-label={`Махни: ${q.text}`} onClick={() => void saveQuestions(questions.filter((_, n) => n !== i))} className="press -mr-2 grid size-11 shrink-0 place-items-center text-soft"><Icon name="close" size={18} /></button>
                </li>
              ))}
            </ul>
            <form className="mt-1.5 flex gap-2" onSubmit={(e) => { e.preventDefault(); add() }}>
              <input aria-label="Въпрос към лекаря" placeholder="Въпрос към лекаря" maxLength={200} value={text} onChange={(e) => setText(e.target.value)} className="field min-w-0 flex-1" />
              <button aria-label="Добави въпроса" className="soft-btn grid size-[52px] shrink-0 place-items-center"><Icon name="plus" /></button>
            </form>
          </div>
        )}
      </div>
      <SheetForm label={item.done ? 'Запази' : 'Прегледът мина'} save={() => edit('kid_items', item.id, { note: said.trim(), done: true, ...(text.trim() && { data: { ...item.data, questions: [...questions, { text: cap(text.trim()), asked: false }] } }) })}>
        <Area label="Какво каза лекарят" rows={3} placeholder="Диагноза, лекарства, кога пак" maxLength={1000} value={said} onChange={(e) => setSaid(e.target.value)} />
        {!item.done && <BellNote>Известие вечерта преди това и 1 час по-рано {where(item.who)}</BellNote>}
      </SheetForm>
    </Sheet>
  )
}
