'use client'

import { useState } from 'react'
import { MenuItem } from '@/components/Menu'
import { Sheet } from '@/components/ui'
import { SUBS, bigMoney, billOf, isIn, isYear, monthTitle, monthWord, periodTitle, sumOf, type Period } from '@/lib/bills'
import { useStore } from '@/lib/store'
import type { Bill } from '@/lib/types'

const payments = (n: number) => (n === 1 ? '1 плащане' : `${n} плащания`)

/** Removing a bill: only for the chosen time or all of it. Of the subscriptions each one goes by itself. */
export function BillActions({ name, period, onGone, onClose }: { name: string; period: Period; /** The whole bill was removed. */ onGone: () => void; onClose: () => void }) {
  const { data, remove, removeMany, addMany, say } = useStore()
  const [drop, setDrop] = useState<{ title: string; rows: Bill[]; all: boolean } | null>(null)
  const all = data.bills.filter((b) => billOf(b) === name)
  const close = (e: React.MouseEvent) => (e.currentTarget as HTMLElement).closest('dialog')?.close()

  if (!drop) {
    const some = all.filter((b) => isIn(period, b.month))
    // For a year or a period also its last payment, which is the month people mean.
    const last = some.map((b) => b.month).sort().at(-1)
    const month = some.filter((b) => b.month === last)
    const item = (label: string, title: string, rows: Bill[]) => (
      <MenuItem key={label} icon="trash" className="text-late [&_svg]:text-late" end={<span className="note shrink-0">{bigMoney(sumOf(rows))}</span>} onClick={() => setDrop({ title, rows, all: rows.length === all.length })}>{label}</MenuItem>
    )
    return (
      <Sheet key="menu" title={`Махане на „${name}“`} onClose={onClose}>
        <div className="-mx-3">
          {name === SUBS ? (
            [...new Set(all.map((b) => b.name))].map((n) => item(n, n, all.filter((b) => b.name === n)))
          ) : (
            <>
              {last && month.length < all.length && item(`Само за ${monthWord(last)} ${last.slice(0, 4)}`, name, month)}
              {some.length > month.length && some.length < all.length && item(`За ${isYear(period) ? 'цялата ' : ''}${periodTitle(period)}`, name, some)}
              {item('За всички месеци', name, all)}
            </>
          )}
        </div>
      </Sheet>
    )
  }
  const { title, rows, all: gone } = drop
  // Without this it would come back next month.
  const plan = rows.length === data.bills.filter((b) => b.name === title && billOf(b) === name).length || gone ? data.monthly_bills.find((m) => m.name === title && m.subscription === (name === SUBS)) : undefined
  const months = rows.map((b) => b.month).sort()
  const [first, last] = [months[0], months[months.length - 1]]
  return (
    <Sheet key="drop" title={`Махане на „${title}“?`} onClose={onClose}>
      <p>{payments(rows.length)} за {bigMoney(sumOf(rows))}, {first === last ? monthTitle(first).toLowerCase() : `от ${monthTitle(first).toLowerCase()} до ${monthTitle(last).toLowerCase()}`}.{plan && ' Няма да влиза и следващите месеци.'}</p>
      <div className="mt-5 flex gap-2.5">
        <button onClick={close} className="soft-btn h-14 flex-1 text-[18px]">Отказ</button>
        <button
          onClick={(e) => {
            const back = async () => {
              if ((await addMany('bills', rows)) && plan) await addMany('monthly_bills', [plan])
            }
            const drop = async () => (!plan || (await remove('monthly_bills', plan.id))) && (await removeMany('bills', rows.map((b) => b.id)))
            void drop().then((ok) => ok && say(`Махнато: ${title}`, () => void back()))
            if (gone) onGone()
            close(e)
          }}
          className="press h-14 flex-1 rounded-[20px] bg-late text-[18px] font-black text-white"
        >
          Махни
        </button>
      </div>
    </Sheet>
  )
}
