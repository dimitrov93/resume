'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { NoTasks } from '@/components/tasks/NoTasks'
import { DoneTasks, TaskRow } from '@/components/tasks/TaskRow'
import { TaskSheet } from '@/components/tasks/TaskSheet'
import { AddButton, Segmented } from '@/components/ui'
import { daysUntil } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { LISTS, type ListId, type Task } from '@/lib/types'

function Tasks() {
  const { data, me } = useStore()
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
  const open = shown.filter((t) => !t.done_at)
  const groups = [
    { title: 'Закъснели', late: true, items: open.filter((t) => t.due && day(t)! < 0) },
    { title: 'Днес', items: open.filter((t) => day(t) === 0) },
    { title: 'Предстоят', items: open.filter((t) => t.due && day(t)! > 0) },
    { title: 'Без дата', items: open.filter((t) => !t.due) },
  ].filter((g) => g.items.length)

  return (
    <main className="page">
      <h1 className="mx-1 mb-3.5">Задачи</h1>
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
      {list && LISTS[list] && (
        <button onClick={() => router.replace('/zadachi')} className="press mt-3 h-11 rounded-2xl bg-pine px-4 text-[16px] font-extrabold text-white">
          Само {LISTS[list]}, покажи всички
        </button>
      )}
      {groups.map((g) => (
        <section key={g.title}>
          <h2 className={`mx-1 mt-5 mb-2 ${g.late ? 'text-late' : ''}`}>{g.title}</h2>
          <ul className="card py-1 pr-3 pl-1.5">{g.items.map((t) => <TaskRow key={t.id} task={t} onOpen={setSheet} />)}</ul>
        </section>
      ))}
      {!groups.length && <NoTasks />}
      <DoneTasks title="Свършени скоро" tasks={shown.filter((t) => t.done_at)} onOpen={setSheet} />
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
