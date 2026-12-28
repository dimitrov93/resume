'use client'

import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { BackLink, TwoLines } from '@/components/ui'
import { clock, tripDay } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { loadLine, placeLine } from '@/lib/summary'
import { products } from '@/lib/text'
import { showMoney, showPrice } from '@/lib/units'

export default function PricesPage() {
  const { price_updates: updates } = useStore().data
  return (
    <main className="page">
      <div className="flex items-center gap-3">
        <BackLink href="/pazar" label="Към пазара" />
        <h1 className="min-w-0 flex-1">Нови цени</h1>
        <Link href="/profil" aria-label="Известия" className="press grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-pine"><Icon name="bell" size={22} /></Link>
      </div>
      {!updates.length && <p className="mx-1 mt-4 text-soft">Цените се проверяват всяка сутрин в 8. Тук ще виждаш какво се е променило.</p>}
      {updates.map((u) => (
        <section key={u.id}>
          <h2 className="mx-1 mt-6">{tripDay(u.created_at)} <span className="text-soft">{clock(u.created_at)}</span></h2>
          <p className="note mx-1 mb-2">Проверено: {products(u.checked)}. {loadLine(u.loads)}</p>
          {u.changes.length ? (
            <ul className="card px-4 py-1.5">
              {u.changes.map((c, n) => (
                <li key={n} className="flex min-h-14 items-center gap-3 py-2">
                  <TwoLines title={c.name} note={placeLine(c)} />
                  <span className="shrink-0 text-right tabular-nums">
                    <b className={`block font-black ${c.old === null ? '' : c.new < c.old ? 'text-leaf-ink' : 'text-coral-ink'}`}>{showPrice(c.new, c.unit)}</b>
                    <span className="note block">{c.old === null ? 'нямаше цена' : `беше ${showMoney(c.old)}`}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="card px-4 py-4">Няма промяна в цените.</p>
          )}
        </section>
      ))}
    </main>
  )
}
