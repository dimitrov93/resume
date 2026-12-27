'use client'

import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { PushSwitch } from '@/components/PushSwitch'
import { tripDay } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { loadLine, placeLine } from '@/lib/summary'
import { showMoney, showPrice } from '@/lib/units'

const clock = (at: string) => new Date(at).toLocaleTimeString('bg-BG', { hour: 'numeric', minute: '2-digit' })

export default function PricesPage() {
  const { price_updates: updates } = useStore().data
  return (
    <main className="page">
      <div className="flex items-center gap-3">
        <Link href="/pazar" aria-label="Към пазара" className="press grid size-12 shrink-0 place-items-center rounded-2xl bg-white"><Icon name="back" size={22} weight={2.6} /></Link>
        <h1>Нови цени</h1>
      </div>
      <PushSwitch />
      {!updates.length && <p className="mx-1 mt-4 text-soft">Цените се проверяват всяка сутрин в 8. Тук ще виждаш какво се е променило.</p>}
      {updates.map((u) => (
        <section key={u.id}>
          <h2 className="mx-1 mt-6">{tripDay(u.created_at)} <span className="text-soft">{clock(u.created_at)}</span></h2>
          <p className="mx-1 mb-2 text-[15px] leading-5 text-soft">Проверено: {u.checked} {u.checked === 1 ? 'продукт' : 'продукта'}. {loadLine(u.loads)}</p>
          {u.changes.length ? (
            <ul className="rounded-[24px] bg-white px-4 py-1.5">
              {u.changes.map((c, n) => (
                <li key={n} className="flex min-h-14 items-center gap-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block font-extrabold break-words">{c.name}</span>
                    <span className="block text-[15px] leading-5 text-soft">{placeLine(c)}</span>
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <b className={`block font-black ${c.old === null ? '' : c.new < c.old ? 'text-leaf-ink' : 'text-coral-ink'}`}>{showPrice(c.new, c.unit)}</b>
                    <span className="block text-[15px] leading-5 text-soft">{c.old === null ? 'нямаше цена' : `беше ${showMoney(c.old)}`}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-[24px] bg-white px-4 py-4">Няма промяна в цените.</p>
          )}
        </section>
      ))}
    </main>
  )
}
