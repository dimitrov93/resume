'use client'

import Link from 'next/link'
import { addMonths, bigMoney, lastFull, monthShort, sumOf } from '@/lib/bills'
import { todayIso } from '@/lib/dates'
import { useStore } from '@/lib/store'

/** Opens the bills from "Дом". It stands among the shelves, with the last months as bars in place of the icon. */
export function BillsTile() {
  const { bills } = useStore().data
  const last = lastFull(bills, todayIso())
  const sums = Array.from({ length: 5 }, (_, i) => sumOf(bills.filter((b) => b.month === addMonths(last, i - 4))))
  const top = Math.max(...sums, 1)
  return (
    <Link href="/dom/smetki" className="press flex min-h-[104px] flex-col justify-between gap-1 rounded-[24px] bg-coral-tint p-3.5 font-extrabold text-coral-ink">
      <span className="flex items-end justify-between gap-2">
        <span aria-hidden className="flex h-8 items-end gap-[3px]">
          {sums.map((sum, i) => <span key={i} className={`w-[7px] rounded-t-[3px] bg-current ${i === 4 ? '' : 'opacity-40'}`} style={{ height: `${Math.max(12, (sum / top) * 100)}%` }} />)}
        </span>
        {bills.length > 0 && <span className="text-right text-[13px] leading-4 whitespace-nowrap">{monthShort(last)}<b className="block">{bigMoney(sums[4])}</b></span>}
      </span>
      Сметки
    </Link>
  )
}
