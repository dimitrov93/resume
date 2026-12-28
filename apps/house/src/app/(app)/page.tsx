'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ExpiringSoon } from '@/components/home/ExpiringSoon'
import { ShoppingLists, TaskLists } from '@/components/home/HomeLists'
import { Install } from '@/components/app/Install'
import { ProfileLink } from '@/components/profile/ProfileLink'
import { DoneTasks, TaskRow } from '@/components/tasks/TaskRow'
import { TaskSheet } from '@/components/tasks/TaskSheet'
import { TransferCard } from '@/components/home/TransferCard'
import { AddButton, Bar } from '@/components/ui'
import { daysUntil, isToday, longToday } from '@/lib/dates'
import { useStore } from '@/lib/store'
import type { Task } from '@/lib/types'

const UPCOMING = 3

export default function HomePage() {
  const { data } = useStore()
  const [sheet, setSheet] = useState<Task | 'new' | null>(null)

  const open = data.tasks.filter((t) => !t.done_at)
  const now = open.filter((t) => t.due && daysUntil(t.due) <= 0)
  const later = open.filter((t) => !t.due || daysUntil(t.due) > 0)
  const done = data.tasks.filter((t) => t.done_at && isToday(t.done_at))
  const total = now.length + done.length

  return (
    <main className="page">
      <header className="flex items-end justify-between">
        <div className="pl-1">
          <p className="note font-bold">{longToday()}</p>
          <h1>Вкъщи</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <ProfileLink />
          <AddButton label="Нова задача" floating={false} onClick={() => setSheet('new')} />
        </div>
      </header>

      <TransferCard />
      <Install closable />

      <section className="card mt-4 py-1.5 pr-3 pl-1.5">
        <div className="flex items-center gap-3 pt-2.5 pr-1 pb-1 pl-3">
          <h2>За днес</h2>
          {total > 0 && (
            <>
              <Bar value={done.length / total} />
              <span className="text-[15px] font-extrabold text-soft">{done.length} от {total}</span>
            </>
          )}
        </div>
        {now.length ? (
          <ul>{now.map((t) => <TaskRow key={t.id} task={t} onOpen={setSheet} />)}</ul>
        ) : (
          <p className="px-3 pt-1 pb-4 text-soft">{done.length ? 'Всичко за днес е готово.' : 'Няма нищо за днес.'}</p>
        )}
      </section>

      <DoneTasks title="Свършени днес" tasks={done} onOpen={setSheet} />

      <ShoppingLists />

      {later.length > 0 && (
        <section>
          <div className="mx-1 mt-5 flex items-center justify-between">
            <h2>Предстои</h2>
            {later.length > UPCOMING && <Link href="/zadachi" className="flex h-11 items-center font-extrabold text-pine">Още {later.length - UPCOMING}</Link>}
          </div>
          <ul className="card mt-1.5 py-1 pr-3 pl-1.5">
            {later.slice(0, UPCOMING).map((t) => <TaskRow key={t.id} task={t} onOpen={setSheet} />)}
          </ul>
        </section>
      )}

      <ExpiringSoon />
      <TaskLists />
      {sheet && <TaskSheet task={sheet === 'new' ? undefined : sheet} onClose={() => setSheet(null)} />}
    </main>
  )
}
