'use client'

import { useEffect, useRef, useState } from 'react'
import { Assignee } from '@/components/Avatar'
import { Icon } from '@/components/Icon'
import { PhoneNotes } from '@/components/tasks/Reminders'
import { RemindHours } from '@/components/tasks/TaskRow'
import { TaskSheet } from '@/components/tasks/TaskSheet'
import { dueLabel } from '@/lib/dates'
import { taskDrafts, type TaskDraft } from '@/lib/drafts'
import type { SaidTask } from '@/lib/said'
import { useStore } from '@/lib/store'
import { tasks as counted } from '@/lib/text'
import { LISTS, REPEATS } from '@/lib/types'
import { usePush } from '@/lib/usePush'

type Props = { draft: TaskDraft; onAgain: () => void; onDrop: () => void; onSaved: () => void }

/** What was understood, to be looked over before it is saved. Every change stays in the draft. */
export function SaidTasks({ draft, onAgain, onDrop, onSaved }: Props) {
  const { me, addMany, remove, say } = useStore()
  const phone = usePush()
  const [tasks, setTasks] = useState(draft.tasks)
  const [open, setOpen] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const saved = useRef(false)
  const first = useRef(draft)
  useEffect(() => {
    if (tasks !== first.current.tasks) taskDrafts.keep(me, { ...first.current, tasks })
  }, [me, tasks])
  // Only when the tasks are on the screen, or this page would jump back to its beginning.
  useEffect(() => () => { if (saved.current) taskDrafts.drop(me, first.current.id) }, [me])

  const drop = (task: SaidTask) => {
    const at = tasks.indexOf(task)
    setTasks((old) => old.filter((t) => t.id !== task.id))
    say(`Махнато: ${task.title}`, () => setTasks((old) => [...old.slice(0, at), task, ...old.slice(at)]))
  }
  const save = async () => {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    const ok = await addMany('tasks', tasks)
    busy.current = false
    setSaving(false)
    if (!ok) return
    say(tasks.length === 1 ? 'Записана е 1 задача.' : `Записани са ${counted(tasks.length)}.`, () => {
      taskDrafts.keep(me, { ...first.current, tasks })
      tasks.forEach((t) => void remove('tasks', t.id))
    })
    saved.current = true
    onSaved()
  }

  const editing = tasks.find((t) => t.id === open)
  const ringing = tasks.filter((t) => t.remind.length)
  return (
    <>
      {draft.heard && (
        <button onClick={onAgain} className="press mt-4 flex w-full items-center gap-3 rounded-[20px] bg-chip px-4 py-3 text-left">
          <span className="line-clamp-3 min-w-0 flex-1 text-[16px] leading-[22px]">„{draft.heard}“</span>
          <Icon name="pencil" size={18} weight={2.6} className="shrink-0 text-pine" />
          <span className="sr-only">Промени</span>
        </button>
      )}
      {tasks.length ? (
        <>
          <section aria-label="Разбрани задачи" className="card mt-3 py-1 pr-1.5 pl-4">
            <ul className="divide-y-2 divide-ground">
              {tasks.map((t, i) => (
                <li key={t.id} className="till-row flex min-h-[68px] items-center gap-1 py-2" style={{ animationDelay: `${Math.min(i, 12) * 55}ms` }}>
                  <button aria-label={`Промени ${t.title}`} onClick={() => setOpen(t.id)} className="press flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block font-extrabold break-words">{t.title}</span>
                      <span className="note block break-words">
                        <span className={`font-extrabold ${t.due ? 'text-pine' : ''}`}>{dueLabel(t.due)}</span>
                        {t.remind.length > 0 && <RemindHours hours={t.remind} />}
                        {`. ${[LISTS[t.list], t.repeat && `Повтаря се: ${REPEATS[t.repeat].toLowerCase()}`, t.note].filter(Boolean).join('. ')}`}
                      </span>
                    </span>
                    <Assignee id={t.assignee} />
                  </button>
                  <button aria-label={`Махни ${t.title}`} onClick={() => drop(t)} className="press grid size-11 shrink-0 place-items-center text-soft"><Icon name="close" size={18} weight={2.8} /></button>
                </li>
              ))}
            </ul>
          </section>
          <p className="note mx-1 mt-2">Докосни задача, за да смениш деня, часа или човека.</p>
          {ringing.length > 0 && <div className="mx-1 mt-3 grid gap-2"><PhoneNotes assignees={ringing.map((t) => t.assignee)} phone={phone} /></div>}
          <p className="note mx-1 mt-4">Ако излезеш, остава като чернова в „Задачи“.</p>
          <button onClick={onDrop} className="delete-btn">Изтрий черновата</button>
        </>
      ) : (
        <p className="mx-1 mt-6 text-center text-soft">Махна всичко. Кажи ми нещо друго.</p>
      )}
      <div className="foot">
        {tasks.length ? (
          <button disabled={saving} onClick={() => void save()} className="main-btn flex items-center justify-center gap-2.5"><Icon name="check" weight={3} />{saving ? 'Записвам…' : `Запиши ${counted(tasks.length)}`}</button>
        ) : (
          <button onClick={onAgain} className="main-btn">Отначало</button>
        )}
      </div>
      {editing && <TaskSheet key={editing.id} task={editing} onSave={(row) => setTasks((old) => old.map((t) => (t.id === editing.id ? { ...row, id: t.id } : t)))} onClose={() => setOpen(null)} />}
    </>
  )
}
