'use client'

import { useLayoutEffect, useRef } from 'react'
import { bigMoney, monthShort, monthTitle } from '@/lib/bills'

const HEIGHT = 164

type Props = { months: { month: string; sum: number; partial: boolean }[]; picked: string; onPick: (month: string) => void }

/** A bar for every month, the newest at the right; the rest is a swipe away. */
export function BillBars({ months, picked, onPick }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const count = months.length
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollLeft = ref.current.scrollWidth
  }, [count])
  const top = Math.max(...months.map((m) => m.sum), 1)
  return (
    <div ref={ref} role="group" aria-label="Месеци" className="-mx-[18px] mt-3.5 flex overflow-x-auto px-3 [scrollbar-width:none]">
      {months.map(({ month, sum, partial }, i) => {
        const on = month === picked
        return (
          <button key={month} aria-pressed={on} aria-label={`${monthTitle(month)}, ${sum ? bigMoney(sum) : 'няма'}`} onClick={() => onPick(month)} className={`flex h-[212px] w-[46px] shrink-0 flex-col items-center justify-end text-[14px] leading-[18px] ${on ? 'font-black' : 'text-soft'}`}>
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
