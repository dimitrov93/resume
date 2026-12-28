'use client'

import { useState } from 'react'
import { ReceiptLink } from '@/components/receipts/ReceiptLink'
import { AddToList } from '@/components/shopping/AddToList'
import { PazarTabs } from '@/components/shopping/PazarTabs'
import { TripSheet } from '@/components/shopping/TripSheet'
import { Tile } from '@/components/ui'
import { monthName, tripDay } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { products } from '@/lib/text'
import type { ShoppingItem, Trip } from '@/lib/types'
import { showMoney } from '@/lib/units'

export default function HistoryPage() {
  const { data } = useStore()
  const [open, setOpen] = useState<Trip | null>(null)
  const [again, setAgain] = useState<{ name: string; items: ShoppingItem[] } | null>(null)
  const months = [...new Set(data.shopping_trips.map((t) => monthName(t.finished_at)))]

  return (
    <main className="page">
      <PazarTabs at="/pazar/istoriya" />
      <h1 className="mx-1 mt-3">История</h1>
      <ReceiptLink />
      {!months.length && <p className="mx-1 mt-4 text-soft">Тук ще са приключените пазарувания: какво сте купили, кога и за колко.</p>}
      {months.map((month) => {
        const trips = data.shopping_trips.filter((t) => monthName(t.finished_at) === month)
        const total = trips.reduce((sum, t) => sum + (t.total ?? 0), 0)
        return (
          <section key={month}>
            <div className="mx-1 mt-5 mb-2 flex items-baseline justify-between gap-3">
              <h2>{month}</h2>
              {total > 0 && <span className="font-extrabold">{showMoney(total)}</span>}
            </div>
            <ul className="card px-3 py-1">
              {trips.map((t) => (
                <li key={t.id}>
                  <button onClick={() => setOpen(t)} className="press flex min-h-[64px] w-full items-center gap-3 py-2 text-left">
                    {t.receipt.length ? <Tile icon="receipt" tint="bg-honey-tint text-honey-ink" /> : <Tile icon="check" size={22} weight={3} tint="bg-leaf-tint text-leaf-ink" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-extrabold">{t.name}</span>
                      <span className="note block">{tripDay(t.finished_at)}, {products(t.items)}</span>
                    </span>
                    {t.total !== null && <span className="shrink-0 font-black tabular-nums">{showMoney(t.total)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {months.length > 0 && <p className="mx-1 mt-4 text-[14px] leading-5 text-soft">Сумите от касови бележки са точни. Другите са приблизителни, по цените в списъка.</p>}
      {open && <TripSheet trip={open} onClose={() => setOpen(null)} onAgain={(items) => { setAgain({ name: open.name, items }); setOpen(null) }} />}
      {again && <AddToList name={again.name} items={again.items} onClose={() => setAgain(null)} />}
    </main>
  )
}
