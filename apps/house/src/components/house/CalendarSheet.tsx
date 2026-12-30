'use client'

import { useState } from 'react'
import { Segmented, Sheet } from '@/components/ui'
import { bigMoney, isIn, isYear, monthTitle, monthWord, oneMonth, wholeYear, type Period } from '@/lib/bills'
import { cap } from '@/lib/text'

type Props = { years: string[]; value: Period; sumIn: (month: string) => number; partial: (month: string) => boolean; onPick: (period: Period) => void; onClose: () => void }

/** A calendar with the sum of every month: one tap for a month, two for a period, or the whole year. */
export function CalendarSheet({ years, value, sumIn, partial, onPick, onClose }: Props) {
  const [year, setYear] = useState(value.to.slice(0, 4))
  /** The first month of a period; '' while it is asked for, null when no period is being chosen. */
  const [from, setFrom] = useState<string | null>(null)
  const pick = (period: Period, e: React.MouseEvent) => {
    onPick(period)
    ;(e.currentTarget as HTMLElement).closest('dialog')?.close()
  }
  const tap = (month: string, e: React.MouseEvent) => {
    if (from === null) return pick(oneMonth(month), e)
    if (!from) return setFrom(month)
    // The other way round is clear enough.
    pick(from <= month ? { from, to: month } : { from: month, to: from }, e)
  }
  const whole = isYear(value) && value.from.startsWith(year)
  const choice = (on: boolean) => `press h-12 rounded-[18px] ${on ? 'bg-mist font-black text-pine' : 'bg-ground font-extrabold'}`
  return (
    <Sheet title={from === null ? 'Избери месец' : from ? 'Сега последния' : 'Докосни първия'} onClose={onClose}>
      {from && <p className="note -mt-3 mb-3">от {monthTitle(from).toLowerCase()} до…</p>}
      {years.length > 1 && <Segmented label="Година" options={years.slice(-4).map((y) => ({ value: y, label: y }))} value={year} onPick={setYear} />}
      <div role="group" aria-label={`Месеци на ${year}`} className="my-3 grid grid-cols-3 gap-2">
        {Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}-01`).map((month) => {
          const sum = sumIn(month)
          const on = from === null ? !isYear(value) && isIn(value, month) : from === month
          const look = on ? 'bg-pine text-white' : !sum ? 'border-2 border-dashed border-line text-soft' : partial(month) ? 'bg-honey-tint text-honey-ink' : 'bg-ground'
          return (
            <button key={month} aria-pressed={on} onClick={(e) => tap(month, e)} className={`press h-[66px] min-w-0 rounded-[18px] text-[16px] leading-[21px] font-extrabold ${look}`}>
              {cap(monthWord(month))}
              <span className="block text-[14px] leading-[19px] font-semibold tabular-nums">{sum ? bigMoney(sum, false) : 'няма'}</span>
            </button>
          )
        })}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button aria-pressed={whole} onClick={(e) => pick(wholeYear(year), e)} className={choice(whole && from === null)}>Цялата {year}</button>
        <button aria-pressed={from !== null} onClick={() => setFrom(from === null ? '' : null)} className={choice(from !== null)}>{from === null ? 'Период' : 'Отказ'}</button>
      </div>
    </Sheet>
  )
}
