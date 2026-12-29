'use client'

import Link from 'next/link'
import { addMonths, bigMoney, lastFull, monthTitle, sumOf } from '@/lib/bills'
import { todayIso } from '@/lib/dates'
import { useStore } from '@/lib/store'

/** Opens the bills from "Дом", with the last months as small bars. */
export function BillsTile() {
  const { bills } = useStore().data
  const last = lastFull(bills, todayIso())
  const sums = Array.from({ length: 8 }, (_, i) => sumOf(bills.filter((b) => b.month === addMonths(last, i - 7))))
  const top = Math.max(...sums, 1)
  return (
    <Link href="/dom/smetki" className="press relative col-span-2 flex min-h-[104px] flex-col overflow-hidden rounded-[24px] bg-mist p-3.5 text-pine">
      <span className="text-[20px] leading-[26px] font-black">Сметки</span>
      <span className="note">{bills.length ? <>{monthTitle(last)}<b className="block font-extrabold">{bigMoney(sums[7])}</b></> : 'Какво плащаме'}</span>
      <span aria-hidden className="absolute right-4 bottom-0 flex h-[78px] items-end gap-[5px]">
        {sums.map((sum, i) => <span key={i} className={`w-[13px] rounded-t-[5px] ${i === 7 ? 'bg-sun' : 'bg-pine/35'}`} style={{ height: `${Math.max(8, (sum / top) * 100)}%` }} />)}
      </span>
    </Link>
  )
}
