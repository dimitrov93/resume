'use client'

import Link from 'next/link'
import { Tile, TwoLines } from '@/components/ui'
import { isToday, tripDay } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { many } from '@/lib/text'
import { Icon } from '@/components/Icon'

/** What the last price update did, in one line. */
export function PricesLink() {
  const last = useStore().data.price_updates[0]
  const n = last?.changes.length ?? 0
  const note = !last ? 'Проверяват се всяка сутрин в 8' : `${isToday(last.created_at) ? 'Днес' : tripDay(last.created_at)}: ${n ? many(n, 'промяна', 'промени') : 'без промяна'}`
  return (
    <Link href="/pazar/ceni" className="card press mt-4 flex min-h-16 items-center gap-3 px-3 py-2">
      <Tile icon="bolt" size={22} tint="bg-leaf-tint text-leaf-ink" />
      <TwoLines title="Нови цени" note={note} />
      <Icon name="down" size={20} weight={2.6} className="-rotate-90 text-soft" />
    </Link>
  )
}
