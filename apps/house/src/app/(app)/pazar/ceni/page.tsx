'use client'

import { useState } from 'react'
import { DayStrip, StoreMoves } from '@/components/shopping/PriceDays'
import { OpenHistory } from '@/components/shopping/PriceHistory'
import { PazarHeader } from '@/components/shopping/PazarHeader'
import { Loading, TwoLines } from '@/components/ui'
import type { Chain } from '@/lib/catalog'
import { clock, todayIso, tripDay } from '@/lib/dates'
import { sellerOf } from '@/lib/history'
import { useStore } from '@/lib/store'
import { loadLine, placeLine, type PriceUpdate } from '@/lib/summary'
import { products } from '@/lib/text'
import { showMoney, showPrice } from '@/lib/units'
import { usePriceDays } from '@/lib/usePrices'

/** What a morning changed on the lists and in the recipes. */
function OurMoves({ update: u }: { update: PriceUpdate }) {
  const [open, setOpen] = useState<{ from: string; chain: Chain } | null>(null)
  return (
    <section>
      <h2 className="mx-1 mt-6">В нашите списъци <span className="text-soft">{clock(u.created_at)}</span></h2>
      <p className="note mx-1 mb-2">Проверено: {products(u.checked)}. {loadLine(u.loads)}</p>
      {u.changes.length ? (
        <ul className="card px-4 py-1">
          {u.changes.map((c, n) => {
            const seller = sellerOf(c.from)
            return (
              <li key={n} className="border-t-2 border-ground first:border-0">
                <button disabled={!seller} onClick={() => setOpen({ from: c.from, chain: seller!.chain })} className="press flex min-h-14 w-full items-center gap-3 py-2 text-left">
                  <TwoLines title={c.name} note={placeLine(c)} />
                  <span className="shrink-0 text-right tabular-nums">
                    <b className={`block font-black ${c.old === null ? '' : c.new < c.old ? 'text-leaf-ink' : 'text-coral-ink'}`}>{showPrice(c.new, c.unit)}</b>
                    <span className="note block">{c.old === null ? 'нямаше цена' : `беше ${showMoney(c.old)}`}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="card px-4 py-4">Няма промяна в цените.</p>
      )}
      {open && <OpenHistory of={{ key: null, from: open.from }} chain={open.chain} onClose={() => setOpen(null)} />}
    </section>
  )
}

export default function PricesPage() {
  const { price_updates: updates } = useStore().data
  const days = usePriceDays()
  const [picked, setPicked] = useState<string | null>(null)
  const day = days?.find((d) => d.day === picked) ?? days?.at(-1)
  return (
    <main className="page">
      <PazarHeader title="Цени" at="/pazar/ceni" />
      {!days ? (
        <Loading className="h-32 rounded-[24px] bg-white/70" />
      ) : !day ? (
        <p className="mx-1 mt-4 text-soft">Цените се проверяват всяка сутрин в 8. Тук ще виждаш какво се е променило.</p>
      ) : (
        <>
          <DayStrip days={days} day={day.day} onPick={setPicked} />
          <p className="mx-1 mt-4 text-[24px] leading-[30px] font-black" aria-live="polite">{tripDay(`${day.day}T12:00:00`)}</p>
          {updates.filter((u) => todayIso(new Date(u.created_at)) === day.day).map((u) => <OurMoves key={u.id} update={u} />)}
          <StoreMoves key={day.day} day={day} />
        </>
      )}
    </main>
  )
}
