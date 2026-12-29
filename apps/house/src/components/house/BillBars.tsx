'use client'

import { useEffect, useRef } from 'react'
import { bigMoney, isIn, monthShort, monthTitle, type Period } from '@/lib/bills'

const HEIGHT = 164

type Props = { months: { month: string; sum: number; partial: boolean }[]; picked: Period; onPick: (month: string) => void }

/** A bar for every month, the newest at the right; the rest is a swipe away. */
export function BillBars({ months, picked, onPick }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const { from, to } = picked
  const placed = useRef(false)
  useEffect(() => {
    const el = ref.current
    const bar = (month: string) => el?.querySelector<HTMLElement>(`[data-month="${month}"]`)
    const last = bar(to) ?? (el?.lastElementChild as HTMLElement | null)
    if (!el || !last) return
    const right = last.offsetLeft - el.offsetLeft + last.offsetWidth
    const left = (bar(from) ?? last).offsetLeft - el.offsetLeft
    // At first the newest is at the right. After that it moves only for a bar that is out of sight.
    const seen = left >= el.scrollLeft && right <= el.scrollLeft + el.clientWidth
    if (!placed.current) el.scrollLeft = el.scrollWidth
    else if (!seen) el.scrollTo({ left: right - el.clientWidth + 58, behavior: 'smooth' })
    placed.current = true
  }, [from, to])
  const top = Math.max(...months.map((m) => m.sum), 1)
  return (
    <div ref={ref} role="group" aria-label="Месеци" className="-mx-[18px] mt-3.5 flex overflow-x-auto px-3 [scrollbar-width:none] pointer-fine:pb-2 pointer-fine:[scrollbar-color:var(--color-edge)_transparent] pointer-fine:[scrollbar-width:thin]">
      {months.map(({ month, sum, partial }, i) => {
        const on = isIn(picked, month)
        return (
          <button key={month} data-month={month} aria-pressed={on} aria-label={`${monthTitle(month)}, ${sum ? bigMoney(sum) : 'няма'}`} onClick={() => onPick(month)} className={`flex h-[212px] w-[46px] shrink-0 flex-col items-center justify-end text-[14px] leading-[18px] ${on ? 'font-black' : 'text-soft'}`}>
            <span
              className={`mb-1.5 w-8 rounded-t-[10px] rounded-b transition-[height] duration-300 ease-out motion-reduce:transition-none ${on ? 'bg-pine' : sum ? 'bg-leaf/40' : 'bg-line'}`}
              style={{ height: sum ? Math.max(8, (sum / top) * HEIGHT) : 4, ...(partial && !on && { background: 'repeating-linear-gradient(135deg, #a4d3c2 0 4px, #d0e5dd 4px 8px)' }) }}
            />
            {monthShort(month)}
            <span className="h-4 text-[13px] leading-4 font-extrabold text-ink">{(i === 0 || month.endsWith('-01-01')) && month.slice(0, 4)}</span>
          </button>
        )
      })}
    </div>
  )
}
