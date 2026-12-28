'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { AddToList } from '@/components/shopping/AddToList'
import { PazarHeader } from '@/components/shopping/PazarHeader'
import { TripSheet } from '@/components/shopping/TripSheet'
import { dayAndWeekday, monthName } from '@/lib/dates'
import { useStore } from '@/lib/store'
import type { ShoppingItem, Trip } from '@/lib/types'
import { showMoney } from '@/lib/units'

/** Only a receipt gives the exact sum. */
const Sum = ({ trips }: { trips: Trip[] }) => {
  const total = trips.reduce((sum, t) => sum + (t.total ?? 0), 0)
  return total > 0 && <span className="shrink-0 font-black tabular-nums">{trips.some((t) => !t.receipt.length) && <span className="text-[15px] font-bold text-soft">около </span>}{showMoney(total)}</span>
}

export default function HistoryPage() {
  const { data } = useStore()
  const [open, setOpen] = useState<Trip | null>(null)
  const [again, setAgain] = useState<{ name: string; items: ShoppingItem[] } | null>(null)
  // a shopping that was just finished is last in the store until the next load
  const newest = data.shopping_trips.toSorted((a, b) => Date.parse(b.finished_at) - Date.parse(a.finished_at))
  const months = [...new Set(newest.map((t) => monthName(t.finished_at)))]

  return (
    <main className="page">
      <PazarHeader title="История" at="/pazar/istoriya" />
      {!months.length && <p className="mx-1 mt-4 text-soft">Тук ще са приключените пазарувания: какво сте купили, кога и за колко.</p>}
      {months.map((month) => {
        const trips = newest.filter((t) => monthName(t.finished_at) === month)
        return (
          <section key={month}>
            <div className="mx-1 mt-5 mb-2.5 flex items-baseline justify-between gap-3 text-[24px] leading-[30px]">
              <h2 className="text-[24px]!">{month}</h2>
              <Sum trips={trips} />
            </div>
            <ul className="card px-4 py-1">
              {trips.map((t) => {
                const { day, weekday } = dayAndWeekday(t.finished_at)
                return (
                  <li key={t.id} className="border-t-2 border-ground first:border-0">
                    <button onClick={() => setOpen(t)} className="press flex min-h-16 w-full items-center gap-3 py-2 text-left">
                      <span className="w-9 shrink-0 text-center"><b className="block text-[20px] leading-[22px] font-black">{day}</b><span className="block text-[14px] leading-4 text-soft">{weekday}</span></span>
                      <span className="min-w-0 flex-1 text-[18px] font-extrabold break-words">{t.name}</span>
                      <Sum trips={[t]} />
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
      <div className="foot"><Link href="/pazar/belezhka" className="main-btn flex items-center justify-center gap-2.5"><Icon name="camera" />Снимай касова бележка</Link></div>
      {open && <TripSheet trip={open} onClose={() => setOpen(null)} onAgain={(items) => { setAgain({ name: open.name, items }); setOpen(null) }} />}
      {again && <AddToList name={again.name} items={again.items} onClose={() => setAgain(null)} />}
    </main>
  )
}
