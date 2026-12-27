'use client'

import { daysUntil, dueLabel, shortDate } from '@/lib/dates'
import { useStore } from '@/lib/store'
import type { Task } from '@/lib/types'
import { Icon } from './Icon'

export function TaskRow({ task, onOpen }: { task: Task; onOpen: (task: Task) => void }) {
  const { data, me, setDone, say } = useStore()
  const done = !!task.done_at
  const left = task.due ? daysUntil(task.due) : null
  const late = !done && left !== null && left < 0
  const who = task.assignee === null ? 'заедно' : task.assignee === me ? 'аз' : (data.members.find((m) => m.user_id === task.assignee)?.name ?? '')
  const tint = task.assignee === null ? 'bg-leaf-tint' : task.assignee === me ? 'bg-sky-tint' : 'bg-coral-tint'
  const details = [task.note, task.last_done && `Последно на ${shortDate(task.last_done)}`].filter(Boolean).join('. ')

  const toggle = () => {
    void setDone(task.id, !done)
    if (!done) say('Готово!', () => void setDone(task.id, false))
  }
  return (
    <li className="flex items-center">
      <button aria-label={`${done ? 'Върни' : 'Отметни'}: ${task.title}`} aria-pressed={done} onClick={toggle} className="press grid size-12 shrink-0 place-items-center">
        <span className={`grid size-[30px] place-items-center rounded-[11px] border-[2.5px] ${done ? 'border-sun bg-sun' : 'border-edge bg-white'}`}>
          {done && <Icon name="check" size={20} weight={3.4} className="pop" />}
        </span>
      </button>
      <button onClick={() => onOpen(task)} className="press flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2 pr-1 pl-1 text-left">
        <span className="min-w-0 flex-1">
          <span className={`block font-extrabold break-words ${done ? 'text-soft line-through' : ''}`}>{task.title}</span>
          <span className="block text-[15px] leading-5 break-words text-soft">
            <span className={`font-extrabold ${late ? 'text-late' : left === 0 ? 'text-pine' : ''}`}>{dueLabel(task.due)}</span>
            {details && `. ${details}`}
          </span>
        </span>
        <span className={`max-w-[96px] shrink-0 truncate rounded-xl px-2.5 py-1 text-[14px] leading-[18px] font-extrabold ${tint}`}>{who}</span>
      </button>
    </li>
  )
}
