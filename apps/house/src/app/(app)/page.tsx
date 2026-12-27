'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Icon, type IconName } from '@/components/Icon'
import { ShoppingLists, TaskLists } from '@/components/HomeLists'
import { Install } from '@/components/Install'
import { DoneTasks, TaskRow } from '@/components/TaskRow'
import { TaskSheet } from '@/components/TaskSheet'
import { TransferCard } from '@/components/TransferCard'
import { AddButton, Bar } from '@/components/ui'
import { daysUntil, inDays, isToday, longToday, shortDate } from '@/lib/dates'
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

  const soon = [
    ...data.cars.flatMap((c) => [
      { what: 'Винетка', of: c.name, date: c.vignette_due, href: '/koli', icon: 'car' as IconName },
      { what: 'Гражданска', of: c.name, date: c.insurance_due, href: '/koli', icon: 'car' as IconName },
      { what: 'Преглед', of: c.name, date: c.inspection_due, href: '/koli', icon: 'car' as IconName },
    ]),
    ...data.documents.map((d) => ({ what: d.title, of: 'Документ', date: d.expires_on, href: '/dom', icon: 'file' as IconName })),
  ]
    .filter((s): s is typeof s & { date: string } => !!s.date && daysUntil(s.date) <= 60)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4)

  return (
    <main className="page">
      <header className="flex items-end justify-between">
        <div className="pl-1">
          <p className="text-[15px] leading-5 font-bold text-soft">{longToday()}</p>
          <h1>Вкъщи</h1>
        </div>
        <AddButton label="Нова задача" floating={false} onClick={() => setSheet('new')} />
      </header>

      <TransferCard />
      <Install closable />

      <section className="mt-4 rounded-[24px] bg-white py-1.5 pr-3 pl-1.5">
        <div className="flex items-center gap-3 pt-2.5 pr-1 pb-1 pl-3">
          <h2>За днес</h2>
          {total > 0 && (
            <>
              <Bar value={done.length / total} color="#1d9a70" />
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
          <ul className="mt-1.5 rounded-[24px] bg-white py-1 pr-3 pl-1.5">
            {later.slice(0, UPCOMING).map((t) => <TaskRow key={t.id} task={t} onOpen={setSheet} />)}
          </ul>
        </section>
      )}

      {soon.length > 0 && (
        <section>
          <h2 className="mx-1 mt-5 mb-2">Изтича скоро</h2>
          <ul className="rounded-[24px] bg-white px-3 py-1.5">
            {soon.map((s) => {
              const left = daysUntil(s.date)
              return (
                <li key={s.what + s.of + s.date}>
                  <Link href={s.href} className="press flex min-h-14 items-center gap-3 py-1.5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-ground text-pine"><Icon name={s.icon} size={22} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-extrabold break-words">{s.what}</span>
                      <span className="block text-[15px] leading-5 text-soft">{s.of}, {shortDate(s.date)}</span>
                    </span>
                    <span className={`shrink-0 rounded-[13px] px-3 py-1.5 text-[15px] leading-5 font-extrabold ${left < 0 ? 'bg-coral-tint text-coral-ink' : left <= 14 ? 'bg-sun' : 'bg-[#dfeae6]'}`}>{inDays(s.date)}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <TaskLists />
      {sheet && <TaskSheet task={sheet === 'new' ? undefined : sheet} onClose={() => setSheet(null)} />}
    </main>
  )
}
