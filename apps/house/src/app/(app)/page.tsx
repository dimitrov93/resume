'use client'

import Link from 'next/link'
import { useState } from 'react'
import { TaskRow } from '@/components/TaskRow'
import { TaskSheet } from '@/components/TaskSheet'
import { AddButton } from '@/components/ui'
import { daysUntil, inDays, longToday, shortDate } from '@/lib/dates'
import { useStore } from '@/lib/store'
import type { ListId, Task } from '@/lib/types'

export default function HomePage() {
  const { data } = useStore()
  const [sheet, setSheet] = useState<Task | 'new' | null>(null)
  const open = data.tasks.filter((t) => !t.done_at)
  // A task ticked a moment ago stays in place, so the tick is visible and easy to undo.
  const next = data.tasks.filter((t) => !t.done_at || daysUntil(t.done_at) === 0).slice(0, 5)
  const count = (list: ListId) => open.filter((t) => t.list === list).length

  const soon = [
    ...data.cars.flatMap((c) => [
      { what: 'Винетка', of: c.name, date: c.vignette_due, href: '/koli' },
      { what: 'Гражданска', of: c.name, date: c.insurance_due, href: '/koli' },
      { what: 'Преглед', of: c.name, date: c.inspection_due, href: '/koli' },
    ]),
    ...data.documents.map((d) => ({ what: d.title, of: 'Документ', date: d.expires_on, href: '/dom' })),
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

      <section className="mt-3.5 rounded-[24px] bg-white py-1.5 pr-3 pl-1.5">
        {next.length ? (
          <ul>{next.map((t) => <TaskRow key={t.id} task={t} onOpen={setSheet} />)}</ul>
        ) : (
          <p className="px-3 py-6 text-soft">Няма нищо за правене. С плюса горе записвате първата задача.</p>
        )}
      </section>

      {soon.length > 0 && (
        <section>
          <h2 className="mx-1 mt-5 mb-2">Наближава</h2>
          <div className="grid grid-cols-2 gap-2.5">
            {soon.map((s, i) => (
              <Link key={s.what + s.of + s.date} href={s.href} className={`press flex min-h-[104px] flex-col justify-between gap-2 rounded-[24px] px-4 py-3.5 ${i === 0 ? 'bg-sun' : 'bg-pine text-white'}`}>
                <span className="text-[26px] leading-7 font-black">{inDays(s.date)}</span>
                <span className="text-[15px] leading-[19px] font-bold break-words">{s.what}, {shortDate(s.date)}<br />{s.of}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mx-1 mt-5 mb-2">Списъци</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { label: 'Къща', n: count('house'), href: '/zadachi?list=house' },
            { label: 'Домакинство', n: count('home'), href: '/zadachi?list=home' },
            { label: 'Коли', n: count('cars'), href: '/zadachi?list=cars' },
            { label: 'Пазар', n: data.shopping.filter((s) => !s.bought_at && !s.in_cart).length, href: '/pazar' },
          ].map((l) => (
            <Link key={l.label} href={l.href} className="press flex h-16 items-center justify-between rounded-[20px] bg-white px-4 text-[16px] font-extrabold">
              {l.label}
              <span className="text-[21px] font-black text-pine">{l.n}</span>
            </Link>
          ))}
        </div>
      </section>
      {sheet && <TaskSheet task={sheet === 'new' ? undefined : sheet} onClose={() => setSheet(null)} />}
    </main>
  )
}
