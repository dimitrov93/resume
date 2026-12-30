'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { TaskDraftRows } from '@/components/ai/DraftRows'
import { Icon } from '@/components/Icon'
import { NoTasks } from '@/components/tasks/NoTasks'
import { DoneTasks, TaskRow } from '@/components/tasks/TaskRow'
import { TaskSheet } from '@/components/tasks/TaskSheet'
import { AddButton, Segmented } from '@/components/ui'
import { daysUntil } from '@/lib/dates'
import { AI_TASKS } from '@/lib/items'
import { useParty } from '@/lib/lately'
import { useStore } from '@/lib/store'
import { LISTS, type ListId, type Task } from '@/lib/types'

function Tasks() {
  const { data, me } = useStore()
  const party = useParty()
  const router = useRouter()
  const params = useSearchParams()
  const list = params.get('list') as ListId | null
  const [who, setWho] = useState<string>('all')
  const [sheet, setSheet] = useState<Task | 'new' | null>(null)
  // A reminder opens its task.
  const asked = data.tasks.find((t) => t.id === params.get('task'))
  const shownSheet = sheet ?? asked
  const close = () => {
    setSheet(null)
    if (asked) router.replace('/zadachi')
  }
  const other = data.members.find((m) => m.user_id !== me)

  const shown = data.tasks.filter(
    (t) => (!list || t.list === list) && (who === 'all' || (who === 'both' ? t.assignee === null : t.assignee === who)),
  )
  const day = (t: Task) => (t.due ? daysUntil(t.due) : null)
  const isOpen = (t: Task) => !t.done_at || t.id === party
  const open = shown.filter(isOpen)
  const groups = [
    { title: 'Закъснели', late: true, items: open.filter((t) => t.due && day(t)! < 0) },
    { title: 'Днес', items: open.filter((t) => day(t) === 0) },
    { title: 'Предстоят', items: open.filter((t) => t.due && day(t)! > 0) },
    { title: 'Без дата', items: open.filter((t) => !t.due) },
  ].filter((g) => g.items.length)

  return (
    <main className="page">
      <header className="page-top mb-3.5 flex items-center justify-between gap-2.5">
        <h1 className="ml-1">Задачи</h1>
        <Link href={AI_TASKS} aria-label="Кажи задача на AI" className="press grid size-13 place-items-center rounded-[18px] bg-white text-pine"><Icon name="mic" size={26} weight={2.4} /></Link>
      </header>
      <Segmented
        label="Чии задачи"
        options={[
          { value: 'all', label: 'Всички' },
          { value: me, label: 'Мои' },
          ...(other ? [{ value: other.user_id, label: other.name }] : []),
          { value: 'both', label: 'Заедно' },
        ]}
        value={who}
        onPick={setWho}
      />
      <TaskDraftRows className="mt-3" />
      {list && LISTS[list] && (
        <button onClick={() => router.replace('/zadachi')} className="press mt-3 h-11 rounded-2xl bg-pine px-4 text-[16px] font-extrabold text-white">
          Само {LISTS[list]}, покажи всички
        </button>
      )}
      {groups.map((g) => (
        <section key={g.title}>
          <h2 className={`mx-1 mt-5 mb-2 ${g.late ? 'text-late' : ''}`}>{g.title}</h2>
          <ul className="card py-1 pr-3 pl-1.5">{g.items.map((t) => <TaskRow key={t.id} task={t} party={t.id === party} onOpen={setSheet} />)}</ul>
        </section>
      ))}
      {!groups.length && <NoTasks />}
      <DoneTasks title="Свършени скоро" tasks={shown.filter((t) => !isOpen(t))} onOpen={setSheet} />
      <AddButton label="Нова задача" onClick={() => setSheet('new')} />
      {shownSheet && <TaskSheet key={shownSheet === 'new' ? 'new' : shownSheet.id} task={shownSheet === 'new' ? undefined : shownSheet} onClose={close} />}
    </main>
  )
}

export default function TasksPage() {
  return (
    <Suspense>
      <Tasks />
    </Suspense>
  )
}
