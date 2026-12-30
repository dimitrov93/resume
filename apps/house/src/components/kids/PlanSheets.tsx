'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { ACTIVITY_LOOK } from '@/components/kids/look'
import { BellNote, Dropdown, Group, KidPick, WhoPick, useWhere } from '@/components/kids/parts'
import { Field, Sheet, SheetForm, Tile, TwoLines, closeAround } from '@/components/ui'
import { shortDate, weekday } from '@/lib/dates'
import { ACTIVITIES, REMINDS, WEEK, dayOfWeek, earlier, hm, titled, type Happening } from '@/lib/kids'
import { useStore } from '@/lib/store'
import { cap } from '@/lib/text'
import type { Activity, KidItem } from '@/lib/types'
import { useKids } from '@/lib/useKids'

const reminds = REMINDS.map((m) => ({ value: String(m), label: m ? `${m === 60 ? '1 час' : m === 90 ? 'час и половина' : `${m} минути`} по-рано` : 'Не напомняй' }))

/** An activity that is every week. */
export function PlanSheet({ item, activity: picked, kid: first, day, onClose }: { item?: KidItem; activity?: Activity; kid: string; day: string; onClose: () => void }) {
  const { add, edit, me, say } = useStore()
  const { dropItem } = useKids()
  const activity = item?.data.activity ?? picked ?? 'other'
  const [kid, setKid] = useState(item?.kid_id ?? first)
  const [title, setTitle] = useState(item?.title ?? (activity === 'other' ? '' : ACTIVITIES[activity]))
  const [days, setDays] = useState(item?.days ?? [dayOfWeek(day)])
  const [at, setAt] = useState(item?.at?.slice(0, 5) ?? '17:30')
  const [ends, setEnds] = useState(item?.data.ends ?? '18:30')
  const [place, setPlace] = useState(item?.data.place ?? '')
  const [who, setWho] = useState(item?.who ?? me)
  const [back, setBack] = useState(item?.data.back ?? me)
  const [remind, setRemind] = useState(String(item ? (item.remind ?? 0) : 20))
  const save = async () => {
    const wrong = !title.trim() ? 'Напиши как се казва.' : !days.length ? 'Избери поне един ден.' : !at ? 'Избери в колко часа е.' : ends && ends <= at ? 'Краят трябва да е след началото.' : ''
    if (wrong) {
      say(wrong)
      return false
    }
    const row = { kid_id: kid, title: titled(title), days, at, who, remind: Number(remind) || null, data: { ...item?.data, activity, ends, place: place.trim(), back } }
    return item ? edit('kid_items', item.id, row) : !!(await add('kid_items', { ...row, kind: 'plan' }))
  }
  return (
    <Sheet title={item ? 'Всяка седмица' : ACTIVITIES[activity]} onClose={onClose}>
      <SheetForm save={save}>
        {!item && <KidPick value={kid} onPick={(id) => id && setKid(id)} />}
        <Field label="Име" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
        <Group label="В кои дни" className="grid grid-cols-7 gap-1.5">
          {WEEK.map((name, i) => <button key={name} type="button" aria-pressed={days.includes(i)} onClick={() => setDays(days.includes(i) ? days.filter((d) => d !== i) : [...days, i].sort())} className="press h-[46px] rounded-[15px] bg-chip text-[16px] font-extrabold aria-pressed:bg-pine aria-pressed:text-white">{name}</button>)}
        </Group>
        <div className="grid grid-cols-2 gap-3">
          <Field label="От" type="time" value={at} onChange={(e) => setAt(e.target.value)} />
          <Field label="До" type="time" value={ends} onChange={(e) => setEnds(e.target.value)} />
        </div>
        <Field label="Къде" placeholder="зала, адрес" maxLength={80} value={place} onChange={(e) => setPlace(e.target.value)} />
        <WhoPick label="Кой води" value={who} onPick={setWho} />
        <WhoPick label="Кой взима" value={back} onPick={setBack} />
        <Dropdown label="Напомняне за тръгване" value={remind} options={reminds} onPick={setRemind} />
      </SheetForm>
      {item && <button className="delete-btn mt-3" onClick={(e) => { const close = e.currentTarget; void dropItem(item).then((ok) => ok && close.closest('dialog')?.close()) }}>Спри заниманието</button>}
    </Sheet>
  )
}

/** One day of an activity: another person takes the child, or it is skipped. */
export function DaySheet({ happening: h, onEdit, onClose }: { happening: Happening; onEdit: () => void; onClose: () => void }) {
  const { changeDay } = useKids()
  const where = useWhere()
  const { item } = h
  const date = shortDate(h.day)
  return (
    <Sheet title={item.title} onClose={onClose} end={<button aria-label="Промени за всяка седмица" onClick={onEdit} className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-ground text-pine"><Icon name="pencil" size={22} /></button>}>
      <div className="grid gap-4">
        <div className="flex items-center gap-3">
          <Tile {...ACTIVITY_LOOK[item.data.activity ?? 'other']} />
          <TwoLines title={`${cap(weekday(h.day))}, ${hm(h.at)}${h.ends ? ` до ${hm(h.ends)}` : ''}`} note={[h.kid.name, item.data.place].filter(Boolean).join(', ')} />
        </div>
        {h.off ? (
          <>
            <p>На {date} е пропуснато. Другите седмици си остават.</p>
            <button className="main-btn" onClick={(e) => { void changeDay(h, { off: false }, 'Върнато в програмата.'); closeAround(e) }}>Все пак ще ходи</button>
          </>
        ) : (
          <>
            <WhoPick label="Кой води" value={h.who} onPick={(who) => void changeDay(h, { who })} />
            <WhoPick label="Кой взима" value={h.back} onPick={(back) => void changeDay(h, { back })} />
            {!!item.remind && <BellNote>Известие в {earlier(h.at, item.remind)} {where(h.who)}</BellNote>}
            <p className="note">Смяната важи само за {date}. С молива се променя за всяка седмица.</p>
            <button className="delete-btn" onClick={(e) => { void changeDay(h, { off: true }, `Пропуска на ${date}.`); closeAround(e) }}>Този път няма да ходи</button>
          </>
        )}
      </div>
    </Sheet>
  )
}
