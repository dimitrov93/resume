'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Icon, type IconName } from '@/components/Icon'
import { DoneTasks, TaskRow } from '@/components/TaskRow'
import { TaskSheet } from '@/components/TaskSheet'
import { TransferCard } from '@/components/TransferCard'
import { AddButton, Bar } from '@/components/ui'
import { daysUntil, inDays, isToday, longToday, shortDate } from '@/lib/dates'
import { useStore } from '@/lib/store'
import type { ListId, Task } from '@/lib/types'

const UPCOMING = 3

export default function HomePage() {
  const { data } = useStore()
  const [sheet, setSheet] = useState<Task | 'new' | null>(null)

  const open = data.tasks.filter((t) => !t.done_at)
  const now = open.filter((t) => t.due && daysUntil(t.due) <= 0)
  const later = open.filter((t) => !t.due || daysUntil(t.due) > 0)
  const done = data.tasks.filter((t) => t.done_at && isToday(t.done_at))
  const total = now.length + done.length
  const count = (list: ListId) => open.filter((t) => t.list === list).length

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

  const lists: { label: string; n: number; href: string; icon: IconName; tint: string }[] = [
    { label: 'Къща', n: count('house'), href: '/zadachi?list=house', icon: 'home', tint: 'bg-sky-tint text-sky-ink' },
    { label: 'Домакинство', n: count('home'), href: '/zadachi?list=home', icon: 'broom', tint: 'bg-leaf-tint text-leaf-ink' },
    { label: 'Коли', n: count('cars'), href: '/zadachi?list=cars', icon: 'car', tint: 'bg-honey-tint text-honey-ink' },
    { label: 'Пазар', n: data.shopping.filter((s) => !s.bought_at && !s.in_cart).length, href: '/pazar', icon: 'basket', tint: 'bg-coral-tint text-coral-ink' },
  ]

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

      <section>
        <h2 className="mx-1 mt-5 mb-2">Списъци</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {lists.map((l) => (
            <Link key={l.label} href={l.href} aria-label={`${l.label}: ${l.n}`} className="press flex min-h-[92px] flex-col justify-between rounded-[24px] bg-white p-3">
              <span className="flex items-center justify-between pr-1">
                <span className={`grid size-10 place-items-center rounded-[14px] ${l.tint}`}><Icon name={l.icon} size={22} /></span>
                <span className={`text-[24px] leading-7 font-black ${l.n ? 'text-ink' : 'text-soft/70'}`}>{l.n}</span>
              </span>
              <span className="pl-0.5 text-[16px] font-extrabold">{l.label}</span>
            </Link>
          ))}
        </div>
      </section>
      {sheet && <TaskSheet task={sheet === 'new' ? undefined : sheet} onClose={() => setSheet(null)} />}
    </main>
  )
}
