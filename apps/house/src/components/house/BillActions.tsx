'use client'

import { useState } from 'react'
import { MenuItem } from '@/components/Menu'
import { Sheet } from '@/components/ui'
import { SUBS, bigMoney, billOf, isIn, monthTitle, monthWord, periodTitle, sumOf, type Period } from '@/lib/bills'
import { useStore } from '@/lib/store'
import type { Bill } from '@/lib/types'

const payments = (n: number) => (n === 1 ? '1 плащане' : `${n} плащания`)

/** Removing a bill: only for the chosen time or all of it. Of the subscriptions each one goes by itself. */
export function BillActions({ name, period, onGone, onClose }: { name: string; period: Period; /** The whole bill was removed. */ onGone: () => void; onClose: () => void }) {
  const { data, removeMany, addMany, say } = useStore()
  const [drop, setDrop] = useState<{ title: string; rows: Bill[]; all: boolean } | null>(null)
  const all = data.bills.filter((b) => billOf(b) === name)
  const close = (e: React.MouseEvent) => (e.currentTarget as HTMLElement).closest('dialog')?.close()

  if (!drop) {
    const some = all.filter((b) => isIn(period, b.month))
    const when = period.from === period.to ? monthWord(period.from) : periodTitle(period)
    const item = (label: string, title: string, rows: Bill[]) => (
      <MenuItem key={label} icon="trash" className="text-late [&_svg]:text-late" end={<span className="note shrink-0">{bigMoney(sumOf(rows))}</span>} onClick={() => setDrop({ title, rows, all: rows.length === all.length })}>{label}</MenuItem>
    )
    return (
      <Sheet key="menu" title={name} onClose={onClose}>
        <div className="-mx-3">
          {name === SUBS ? (
            [...new Set(all.map((b) => b.name))].map((n) => item(`Махни „${n}“`, n, all.filter((b) => b.name === n)))
          ) : (
            <>
              {some.length > 0 && some.length < all.length && item(`Махни само за ${when}`, name, some)}
              {item('Махни я от всички месеци', name, all)}
            </>
          )}
        </div>
      </Sheet>
    )
  }
  const { title, rows, all: gone } = drop
  const months = rows.map((b) => b.month).sort()
  const [first, last] = [months[0], months[months.length - 1]]
  return (
    <Sheet key="drop" title={`Махане на „${title}“?`} onClose={onClose}>
      <p>{payments(rows.length)} за {bigMoney(sumOf(rows))}, {first === last ? monthTitle(first).toLowerCase() : `от ${monthTitle(first).toLowerCase()} до ${monthTitle(last).toLowerCase()}`}.</p>
      <div className="mt-5 flex gap-2.5">
        <button onClick={close} className="soft-btn h-14 flex-1 text-[18px]">Отказ</button>
        <button
          onClick={(e) => {
            void removeMany('bills', rows.map((b) => b.id)).then((ok) => ok && say(`Махнато: ${title}`, () => void addMany('bills', rows)))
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
