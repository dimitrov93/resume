'use client'

import Link from 'next/link'
import { isToday, tripDay } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { Icon } from './Icon'

/** What the last price update did, in one line. */
export function PricesLink() {
  const last = useStore().data.price_updates[0]
  const n = last?.changes.length ?? 0
  const note = !last ? 'Проверяват се всяка сутрин в 8' : `${isToday(last.created_at) ? 'Днес' : tripDay(last.created_at)}: ${n ? `${n} ${n === 1 ? 'промяна' : 'промени'}` : 'без промяна'}`
  return (
    <Link href="/pazar/ceni" className="press mt-4 flex min-h-16 items-center gap-3 rounded-[24px] bg-white px-3 py-2">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-leaf-tint text-leaf-ink"><Icon name="bolt" size={22} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-extrabold">Нови цени</span>
        <span className="block text-[15px] leading-5 text-soft">{note}</span>
      </span>
      <Icon name="down" size={20} weight={2.6} className="-rotate-90 text-soft" />
    </Link>
  )
}
