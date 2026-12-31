'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { AliveHome } from '@/components/alive/AliveHome'
import { Alone } from '@/components/home/Alone'
import { ExpiringSoon } from '@/components/home/ExpiringSoon'
import { ShoppingLists, TaskLists } from '@/components/home/HomeLists'
import { Install } from '@/components/app/Install'
import { DoneTasks, TaskRow } from '@/components/tasks/TaskRow'
import { TaskSheet } from '@/components/tasks/TaskSheet'
import { HomeSwitch } from '@/components/home/HomeSwitch'
import { TransferCard } from '@/components/home/TransferCard'
import { KidsToday } from '@/components/kids/KidsToday'
import { PetsToday } from '@/components/pets/PetsToday'
import { Bar } from '@/components/ui'
import { useAlive } from '@/lib/aliveOn'
import { daysUntil, isToday, longToday } from '@/lib/dates'
import { kidsToday } from '@/lib/kids'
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
  const alive = useAlive()
  const [sheet, setSheet] = useState<Task | null>(null)

  const open = useMemo(() => data.tasks.filter((t) => !t.done_at || t.id === party), [data.tasks, party])
  const now = useMemo(() => open.filter((t) => t.due && daysUntil(t.due) <= 0), [open])
  const later = open.filter((t) => !t.due || daysUntil(t.due) > 0)
  const done = data.tasks.filter((t) => t.done_at && t.id !== party && isToday(t.done_at))
  const pets = petsToday(data)
  const kids = kidsToday(data)
  const ready = done.length + pets.done + kids.done
  const waiting = now.length + pets.open.length + kids.open.length + kids.fees.length
  const total = waiting + ready
  // For the house a task is done with its tick, not when it leaves its place in the list.
  const ticked = now.filter((t) => t.done_at).length

  const sections = (
    <>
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
        {waiting + kids.happenings.length ? (
          <ul>
            {now.map((t) => <TaskRow key={t.id} task={t} party={t.id === party} onOpen={setSheet} />)}
            <KidsToday />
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
    </>
  )
  return (
    <>
      {alive ? (
        <AliveHome now={now} ready={ready + ticked} waiting={waiting - ticked} onTask={setSheet}>{sections}</AliveHome>
      ) : (
        <main className="page">
          <header className="flex items-end gap-2.5">
            <div className="min-w-0 flex-1 pl-1">
              <p className="note font-bold">{longToday()}</p>
              <h1 className={`break-words ${(home?.name.length ?? 0) > 12 ? 'text-[25px]! leading-[30px]!' : ''}`}>{home?.name}</h1>
            </div>
            <HomeSwitch />
          </header>
          {sections}
        </main>
      )}
      {sheet && <TaskSheet task={sheet} onClose={() => setSheet(null)} />}
    </>
  )
}
