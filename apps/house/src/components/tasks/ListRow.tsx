'use client'

import { useState } from 'react'
import { Assignee } from '@/components/Avatar'
import { Icon } from '@/components/Icon'
import { StoreLogo } from '@/components/shopping/StoreLogo'
import { RemindHours } from '@/components/tasks/TaskRow'
import { AddLine } from '@/components/tasks/RowsEditor'
import { TaskSheet } from '@/components/tasks/TaskSheet'
import { CHAINS } from '@/lib/catalog'
import { daysUntil, dueLabel } from '@/lib/dates'
import { celebrate, unfolded } from '@/lib/lately'
import { useStore } from '@/lib/store'
import { logoOf, seenRows, type SeenRow } from '@/lib/taskRows'
import type { Task } from '@/lib/types'
import { costOf, showAmount, showMoney } from '@/lib/units'
import { useTaskRows } from '@/lib/useTaskRows'

/** How many of the rows are done, as a ring that fills. */
const Ring = ({ done, all }: { done: number; all: number }) => (
  <span className="relative grid size-[38px] place-items-center text-[13px] leading-none font-black text-leaf-ink">
    <svg aria-hidden viewBox="0 0 38 38" fill="none" strokeWidth={4} strokeLinecap="round" className="count-ring absolute inset-0 -rotate-90">
      <circle cx="19" cy="19" r="16.5" stroke="var(--color-line)" />
      <circle cx="19" cy="19" r="16.5" pathLength={100} stroke={done ? 'var(--color-leaf)' : 'none'} strokeDasharray={100} strokeDashoffset={100 - (done / all) * 100} />
    </svg>
    {done}/{all}
  </span>
)

const COLORS = ['bg-sun', 'bg-coral', 'bg-leaf', 'bg-sky-ink']
const Confetti = () => (
  <span aria-hidden className="confetti pointer-events-none absolute top-7 left-5 z-10">
    {Array.from({ length: 14 }, (_, i) => (
      <i key={i} className={COLORS[i % 4]} style={{ '--x': `${Math.round(Math.cos(i * 0.45) * (50 + (i % 3) * 22))}px`, '--y': `${Math.round(Math.sin(i * 0.45) * (50 + (i % 3) * 22))}px` } as React.CSSProperties} />
    ))}
  </span>
)

function SubRow({ seen: { row, item, done }, onTick }: { seen: SeenRow; onTick: () => void }) {
  const product = item ?? row.product
  const store = product && logoOf(product)
  const cost = item ? costOf(item) : null
  const note = product && [store && CHAINS[store], showAmount(product.amount, product.unit), row.waiting && 'влиза в Пазар ден по-рано'].filter(Boolean).join(', ')
  return (
    <li>
      <button aria-pressed={done} onClick={onTick} className="press flex min-h-[50px] w-full items-center gap-2.5 py-1.5 pl-2 text-left">
        <span className={`grid size-[27px] shrink-0 place-items-center rounded-[10px] border-[2.5px] ${done ? 'border-leaf-ink bg-leaf-ink text-white' : 'border-edge bg-white'}`}>{done && <Icon name="check" size={18} weight={3.4} className="pop" />}</span>
        <span className="min-w-0 flex-1">
          <span className={`block font-extrabold break-words ${done ? 'text-soft line-through decoration-2' : ''}`}>{row.title}</span>
          {note && <span className="note block break-words">{note}</span>}
        </span>
        {cost !== null && <span className="shrink-0 text-[15px] font-extrabold text-soft">{showMoney(cost)}</span>}
        {store && <span className={done ? 'opacity-50' : ''}><StoreLogo chain={store} size={30} /></span>}
      </button>
    </li>
  )
}

/** An open task that is a list: a tap shows its rows, each with its own tick. */
export function ListRow({ task, party, onOpen }: { task: Task; party: boolean; onOpen: (task: Task) => void }) {
  const { data } = useStore()
  const { tick, finish, addRow } = useTaskRows()
  const [open, setOpen] = useState(() => unfolded.get(task.id) ?? (!!task.due && daysUntil(task.due) <= 0))
  const [line, setLine] = useState('')
  const [picking, setPicking] = useState(false)
  const rows = seenRows(data, task.id)
  const done = rows.filter((r) => r.done).length
  const left = rows.filter((r) => !r.done).map((r) => r.row.title)
  const days = task.due ? daysUntil(task.due) : null
  const full = done === rows.length

  const flip = () => {
    unfolded.set(task.id, !open)
    setOpen(!open)
  }
  const onTick = (seen: SeenRow) => {
    if (!seen.done && left.length === 1) celebrate(task.id)
    tick(seen, rows, task.title)
  }
  return (
    <li className="relative">
      {party && <Confetti />}
      <div className="flex items-center">
        <button aria-label={full ? `Отметни: ${task.title}` : `${task.title}: ${done} от ${rows.length}`} onClick={() => (full && !party ? void finish(task.id) : flip())} className="press grid size-12 shrink-0 place-items-center"><Ring done={done} all={rows.length} /></button>
        <button aria-expanded={open} onClick={flip} className="press flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2 pr-1 pl-1 text-left">
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold break-words">{task.title}</span>
            <span className="note block break-words">
              <span className={`font-extrabold ${days !== null && days < 0 ? 'text-late' : days === 0 ? 'text-pine' : ''}`}>{dueLabel(task.due)}</span>
              {task.due && task.remind.length > 0 && <RemindHours hours={task.remind} />}
              {open && task.note && `. ${task.note}`}
            </span>
            {!open && left.length > 0 && <span className="note line-clamp-2 break-words">{left.join(', ')}</span>}
          </span>
          <Assignee id={task.assignee} />
        </button>
      </div>
      {open && (
        <div className="unfold ml-[23px] border-l-[2.5px] border-line pb-2 pl-1">
          <ul>{rows.map((r) => <SubRow key={r.row.id} seen={r} onTick={() => onTick(r)} />)}</ul>
          <div className="pt-1.5 pl-2"><AddLine rows={rows.map((r) => r.row)} line={line} onLine={setLine} onAdd={(row) => void addRow(task.id, row)} /></div>
          <div className="flex flex-wrap gap-2 pt-2 pl-2">
            <button onClick={() => onOpen(task)} className="soft-btn flex h-11 items-center gap-1.5 px-3 text-[16px]"><Icon name="pencil" size={18} weight={2.6} />Промени</button>
            <button onClick={() => setPicking(true)} className="soft-btn flex h-11 items-center gap-1.5 px-3 text-[16px]"><Icon name="basket" size={20} weight={2.4} />От Пазар</button>
          </div>
        </div>
      )}
      {picking && <TaskSheet task={task} picking onClose={() => setPicking(false)} />}
    </li>
  )
}
