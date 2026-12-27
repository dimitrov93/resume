'use client'

import { useEffect, useState } from 'react'
import { AddToList } from '@/components/AddToList'
import { StoreName } from '@/components/Chosen'
import { Icon } from '@/components/Icon'
import { PazarTabs } from '@/components/PazarTabs'
import { Sheet } from '@/components/ui'
import { monthName, tripDay } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { supabase } from '@/lib/supabase'
import type { ShoppingItem, Trip } from '@/lib/types'
import { costOf, showAmount, showMoney } from '@/lib/units'

const products = (n: number) => `${n} ${n === 1 ? 'продукт' : 'продукта'}`

function TripSheet({ trip, onAgain, onClose }: { trip: Trip; onAgain: (items: ShoppingItem[]) => void; onClose: () => void }) {
  const { remove } = useStore()
  const [items, setItems] = useState<ShoppingItem[] | 'failed' | null>(null)
  useEffect(() => {
    let gone = false
    void supabase.from('shopping').select('*').eq('trip_id', trip.id).order('created_at').then(({ data, error }) => { if (!gone) setItems(error ? 'failed' : (data as ShoppingItem[])) })
    return () => {
      gone = true
    }
  }, [trip.id])
  return (
    <Sheet title={trip.name} onClose={onClose}>
      <p className="-mt-3 mb-3 text-soft">{tripDay(trip.finished_at)}{trip.total !== null && `, около ${showMoney(trip.total)}`}</p>
      {items === 'failed' ? (
        <p>Продуктите не се заредиха. Провери връзката.</p>
      ) : !items ? (
        <div role="status" aria-label="Зарежда се" className="h-40 rounded-[18px] bg-ground" />
      ) : (
        <>
          <ul>
            {items.map((i) => {
              const cost = costOf(i)
              return (
                <li key={i.id} className="flex min-h-12 items-center gap-3 py-1.5">
                  <span className="min-w-0 flex-1 font-extrabold break-words">{i.name}<StoreName chains={i.chains} /></span>
                  <span className="shrink-0 text-right text-[15px] leading-5 text-soft"><b className="block text-ink">{showAmount(i.amount, i.unit)}</b>{cost !== null && showMoney(cost)}</span>
                </li>
              )
            })}
          </ul>
          {items.length > 0 && <button onClick={() => onAgain(items)} className="main-btn mt-4">Купи пак</button>}
        </>
      )}
      <button className="press mt-2 h-11 w-full font-extrabold text-late" onClick={(e) => { const dialog = e.currentTarget.closest('dialog'); if (confirm('Да го изтрия ли от историята? Това не може да се върне.')) void remove('shopping_trips', trip.id).then((ok) => ok && dialog?.close()) }}>
        Изтрий от историята
      </button>
    </Sheet>
  )
}

export default function HistoryPage() {
  const { data } = useStore()
  const [open, setOpen] = useState<Trip | null>(null)
  const [again, setAgain] = useState<{ name: string; items: ShoppingItem[] } | null>(null)
  const months = [...new Set(data.shopping_trips.map((t) => monthName(t.finished_at)))]

  return (
    <main className="page">
      <PazarTabs at="/pazar/istoriya" />
      <h1 className="mx-1 mt-3">История</h1>
      {!months.length && <p className="mx-1 mt-3 text-soft">Тук ще са приключените пазарувания: какво сте купили, кога и за колко.</p>}
      {months.map((month) => {
        const trips = data.shopping_trips.filter((t) => monthName(t.finished_at) === month)
        const total = trips.reduce((sum, t) => sum + (t.total ?? 0), 0)
        return (
          <section key={month}>
            <div className="mx-1 mt-5 mb-2 flex items-baseline justify-between gap-3">
              <h2>{month}</h2>
              {total > 0 && <span className="font-extrabold">{showMoney(total)}</span>}
            </div>
            <ul className="rounded-[24px] bg-white px-3 py-1">
              {trips.map((t) => (
                <li key={t.id}>
                  <button onClick={() => setOpen(t)} className="press flex min-h-[64px] w-full items-center gap-3 py-2 text-left">
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-leaf-tint text-leaf-ink"><Icon name="check" size={22} weight={3} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-extrabold">{t.name}</span>
                      <span className="block text-[15px] leading-5 text-soft">{tripDay(t.finished_at)}, {products(t.items)}</span>
                    </span>
                    {t.total !== null && <span className="shrink-0 font-black tabular-nums">{showMoney(t.total)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {months.length > 0 && <p className="mx-1 mt-4 text-[14px] leading-5 text-soft">Сумите са приблизителни, по цените в списъка.</p>}
      {open && <TripSheet trip={open} onClose={() => setOpen(null)} onAgain={(items) => { setAgain({ name: open.name, items }); setOpen(null) }} />}
      {again && <AddToList name={again.name} items={again.items} onClose={() => setAgain(null)} />}
    </main>
  )
}
