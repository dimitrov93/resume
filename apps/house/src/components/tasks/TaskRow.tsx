'use client'

import { daysUntil, doneLabel, dueLabel, shortDate } from '@/lib/dates'
import { hoursLabel } from '@/lib/remind'
import { useStore } from '@/lib/store'
import type { Task } from '@/lib/types'
import { Assignee } from '@/components/Avatar'
import { Icon } from '@/components/Icon'
import { ListRow } from '@/components/tasks/ListRow'
import { rowCount, rowsOf } from '@/lib/taskRows'

export const RemindHours = ({ hours }: { hours: string[] }) => (
  <span className="ml-1.5 whitespace-nowrap font-extrabold text-honey-ink">
    <Icon name="bell" size={15} weight={2.8} className="mr-0.5 inline align-[-2px]" />
    <span className="sr-only">Напомня в </span>
    {hoursLabel(hours)}
  </span>
)

type RowProps = { task: Task; onOpen: (task: Task) => void }

/** A task, or a list with its rows while it is open. `done` can be behind the database for the second of the confetti. */
export function TaskRow({ party = false, ...props }: RowProps & { /** It was finished a moment ago and is still celebrated. */ party?: boolean }) {
  const { data } = useStore()
  const rows = rowsOf(data, props.task.id).length
  return rows && (!props.task.done_at || party) ? <ListRow {...props} party={party} /> : <OneTask {...props} rows={rows} />
}

function OneTask({ task, onOpen, rows }: RowProps & { rows: number }) {
  const { setDone, say } = useStore()
  const done = !!task.done_at
  const left = task.due ? daysUntil(task.due) : null
  const late = !done && left !== null && left < 0
  const details = done ? (rows ? rowCount(rows) : '') : [task.note, task.last_done && `Последно на ${shortDate(task.last_done)}`].filter(Boolean).join('. ')

  const toggle = () => {
    void setDone(task.id, !done)
    if (!done) say('Готово!', () => void setDone(task.id, false))
  }
  return (
    <li className="flex items-center" data-done={done || undefined}>
      <button aria-label={`${done ? 'Върни' : 'Отметни'}: ${task.title}`} aria-pressed={done} onClick={toggle} className="press grid size-12 shrink-0 place-items-center">
        <span className={`grid size-[30px] place-items-center rounded-[11px] border-[2.5px] ${done ? 'border-leaf-ink bg-leaf-ink text-white' : 'border-edge bg-white'}`}>
          {done && <Icon name="check" size={20} weight={3.4} className="pop" />}
        </span>
      </button>
      <button onClick={() => onOpen(task)} className={`press flex ${done ? 'min-h-14' : 'min-h-16'} min-w-0 flex-1 items-center gap-3 py-2 pr-1 pl-1 text-left`}>
        <span className="min-w-0 flex-1">
          <span className={`block font-extrabold break-words ${done ? 'text-soft line-through decoration-2' : ''}`}>{task.title}</span>
          <span className="note block break-words">
            <span className={`font-extrabold ${done ? 'text-leaf-ink' : late ? 'text-late' : left === 0 ? 'text-pine' : ''}`}>{done ? doneLabel(task.done_at!) : dueLabel(task.due)}</span>
            {!done && task.due && task.remind.length > 0 && (
              <RemindHours hours={task.remind} />
            )}
            {details && `. ${details}`}
          </span>
        </span>
        <span className={done ? 'opacity-60' : ''}><Assignee id={task.assignee} /></span>
      </button>
    </li>
  )
}

/** Finished tasks sit apart from the open ones: no white card, folded unless `open`. */
export function DoneTasks({ title, tasks, onOpen, open = false }: { title: string; tasks: Task[]; onOpen: (task: Task) => void; open?: boolean }) {
  if (!tasks.length) return null
  return (
    <details open={open} className="group mt-5 rounded-[24px] border-2 border-line px-1.5 py-1">
      <summary className="flex h-12 cursor-pointer list-none items-center gap-3 px-2 font-extrabold text-leaf-ink [&::-webkit-details-marker]:hidden">
        <Icon name="check" size={22} weight={3} />
        <span className="flex-1">{title}</span>
        <span>{tasks.length}</span>
        <Icon name="down" size={20} weight={2.6} className="transition-transform group-open:rotate-180" />
      </summary>
      <ul className="pr-1.5 pb-1">{tasks.map((t) => <TaskRow key={t.id} task={t} onOpen={onOpen} />)}</ul>
    </details>
  )
}
