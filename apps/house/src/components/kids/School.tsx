'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import type { Open } from '@/components/kids/KidSheets'
import { EVENT_LOOK, FEE_LOOK } from '@/components/kids/look'
import { DueBadge, Tick, Tile, TwoLines } from '@/components/ui'
import { shortDate, todayIso } from '@/lib/dates'
import { hm, inOrder, itemsOf, titled } from '@/lib/kids'
import { useStore } from '@/lib/store'
import type { Kid } from '@/lib/types'
import { showMoney } from '@/lib/units'
import { useKids } from '@/lib/useKids'

/** What goes in the bag, the dates and the fees. */
export function School({ kid, onOpen }: { kid: Kid; onOpen: (open: Open) => void }) {
  const { data, edit } = useStore()
  const { pay } = useKids()
  const [text, setText] = useState('')
  const saveBag = (bag: Kid['bag']) => edit('kids', kid.id, { bag })
  const dates = inOrder(itemsOf(data.kid_items, kid.id, 'event')).filter((d) => d.day! >= todayIso())
  const fees = inOrder(itemsOf(data.kid_items, kid.id, 'fee'))
  const open = [...fees.filter((f) => !f.done), ...fees.filter((f) => f.done).reverse().slice(0, 3)]
  const add = () => {
    if (!text.trim()) return
    void saveBag([...kid.bag, { name: titled(text).slice(0, 60), packed: false }])
    setText('')
  }
  return (
    <>
      <section className="card mt-3.5 p-4">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <h2>За следващия ден</h2>
          {kid.bag.some((b) => b.packed) && <button className="min-h-11 font-extrabold text-pine" onClick={() => void saveBag(kid.bag.map((b) => ({ ...b, packed: false })))}>Отначало</button>}
        </div>
        <ul>
          {kid.bag.map((b, i) => (
            <li key={`${b.name} ${i}`} className="flex items-center gap-1">
              <button aria-pressed={b.packed} onClick={() => void saveBag(kid.bag.map((o, n) => (n === i ? { ...o, packed: !o.packed } : o)))} className="press flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left"><Tick on={b.packed} small /><span className={`min-w-0 break-words ${b.packed ? 'text-soft line-through' : ''}`}>{b.name}</span></button>
              <button aria-label={`Махни ${b.name}`} onClick={() => void saveBag(kid.bag.filter((_, n) => n !== i))} className="press -mr-2 grid size-11 shrink-0 place-items-center text-soft"><Icon name="close" size={18} /></button>
            </li>
          ))}
        </ul>
        <form className="mt-1.5 flex gap-2" onSubmit={(e) => { e.preventDefault(); add() }}>
          <input aria-label="Какво да носи" placeholder="Какво да носи" maxLength={60} value={text} onChange={(e) => setText(e.target.value)} className="field min-w-0 flex-1" />
          <button aria-label="Добави" className="soft-btn grid size-[52px] shrink-0 place-items-center"><Icon name="plus" /></button>
        </form>
      </section>
      <section className="card mt-3 px-4 py-3.5">
        <h2>Дати</h2>
        {dates.length ? dates.map((d) => (
          <button key={d.id} onClick={() => onOpen({ is: 'event', id: d.id })} className="press flex min-h-16 w-full items-center gap-3 py-2 text-left">
            <Tile {...EVENT_LOOK} />
            <TwoLines title={d.title} note={[shortDate(d.day!), d.at && hm(d.at)].filter(Boolean).join(', ')} />
            <DueBadge date={d.day!} soon={7} tint="bg-honey" />
          </button>
        )) : <p className="note mt-1">Срещи, празници и почивни дни.</p>}
      </section>
      <section className="card mt-3 px-4 py-3.5">
        <h2>Такси</h2>
        {open.length ? open.map((f) => (
          <div key={f.id} className="flex min-h-16 items-center gap-3">
            <button onClick={() => onOpen({ is: 'fee', id: f.id })} className="press flex min-w-0 flex-1 items-center gap-3 py-2 text-left">
              <Tile {...FEE_LOOK} />
              <TwoLines title={f.title} note={`${showMoney(Number(f.data.amount))}, ${f.done ? 'платена' : `до ${shortDate(f.day!)}`}`} />
            </button>
            {f.done ? <Tick on small /> : <button aria-label={`Платих: ${f.title}`} onClick={() => void pay(f)} className="soft-btn h-11 shrink-0 px-4 text-[15px]">Платих</button>}
          </div>
        )) : <p className="note mt-1">Няма такси.</p>}
      </section>
    </>
  )
}
