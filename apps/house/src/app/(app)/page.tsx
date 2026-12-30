'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Alone } from '@/components/home/Alone'
import { ExpiringSoon } from '@/components/home/ExpiringSoon'
import { ShoppingLists, TaskLists } from '@/components/home/HomeLists'
import { Install } from '@/components/app/Install'
import { DoneTasks, TaskRow } from '@/components/tasks/TaskRow'
import { TaskSheet } from '@/components/tasks/TaskSheet'
import { HomeSwitch } from '@/components/home/HomeSwitch'
import { TransferCard } from '@/components/home/TransferCard'
import { PetsToday } from '@/components/pets/PetsToday'
import { AddButton, Bar } from '@/components/ui'
import { daysUntil, isToday, longToday } from '@/lib/dates'
import { petsToday } from '@/lib/pets'
import { useHomes } from '@/lib/homes'
import { useParty } from '@/lib/lately'
import { useStore } from '@/lib/store'
import type { Task } from '@/lib/types'

const UPCOMING = 3

export default function HomePage() {
  const { data } = useStore()
  const { home } = useHomes()
  const party = useParty()
  const [sheet, setSheet] = useState<Task | 'new' | null>(null)

  const open = data.tasks.filter((t) => !t.done_at || t.id === party)
  const now = open.filter((t) => t.due && daysUntil(t.due) <= 0)
  const later = open.filter((t) => !t.due || daysUntil(t.due) > 0)
  const done = data.tasks.filter((t) => t.done_at && t.id !== party && isToday(t.done_at))
  const pets = petsToday(data)
  const ready = done.length + pets.done
  const total = now.length + pets.open.length + ready

  return (
    <main className="page">
      <header className="flex items-end gap-2.5">
        <div className="min-w-0 flex-1 pl-1">
          <p className="note font-bold">{longToday()}</p>
          <h1 className={`break-words ${(home?.name.length ?? 0) > 9 ? 'text-[25px]! leading-[30px]!' : ''}`}>{home?.name}</h1>
        </div>
        <HomeSwitch />
        <AddButton label="Нова задача" floating={false} onClick={() => setSheet('new')} />
      </header>

      <TransferCard />
      <Alone />
      <Install closable />

      <section className="card mt-4 py-1.5 pr-3 pl-1.5">
        <div className="flex items-center gap-3 pt-2.5 pr-1 pb-1 pl-3">
          <h2>За днес</h2>
          {total > 0 && (
            <>
              <Bar value={ready / total} />
              <span className="text-[15px] font-extrabold text-soft">{ready} от {total}</span>
            </>
          )}
        </div>
        {now.length + pets.open.length ? (
          <ul>
            {now.map((t) => <TaskRow key={t.id} task={t} party={t.id === party} onOpen={setSheet} />)}
            <PetsToday jobs={pets.open} />
          </ul>
        ) : (
          <p className="px-3 pt-1 pb-4 text-soft">{ready ? 'Всичко за днес е готово.' : 'Няма нищо за днес.'}</p>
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
            {later.slice(0, UPCOMING).map((t) => <TaskRow key={t.id} task={t} party={t.id === party} onOpen={setSheet} />)}
          </ul>
        </section>
      )}

      <ExpiringSoon />
      <TaskLists />
      {sheet && <TaskSheet task={sheet === 'new' ? undefined : sheet} onClose={() => setSheet(null)} />}
    </main>
  )
}
