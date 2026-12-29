'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Menu, MenuItem, MenuLine } from '@/components/Menu'
import { Sheet, SheetForm } from '@/components/ui'
import { monthTitle, oneMonth, periodTitle, stepPeriod, wholeYear, type Period } from '@/lib/bills'

type Props = { months: string[]; value: Period; onPick: (period: Period) => void }

/** Which month, year or stretch of time is shown: arrows for the next one and a menu with all of them. */
export function PeriodPick({ months, value, onPick }: Props) {
  const [asking, setAsking] = useState(false)
  const title = periodTitle(value)
  const years = [...new Set(months.map((m) => m.slice(0, 4)))].reverse()
  const arrow = (by: 1 | -1) => {
    const next = stepPeriod(value, by, months)
    return (
      <button aria-label={by < 0 ? 'Назад във времето' : 'Напред във времето'} disabled={!next} onClick={() => next && onPick(next)} className="press grid size-11 shrink-0 place-items-center rounded-2xl text-pine disabled:opacity-25">
        <Icon name="back" size={22} weight={2.8} className={by < 0 ? '' : 'rotate-180'} />
      </button>
    )
  }
  return (
    <div className="mt-4 flex items-center justify-between rounded-[20px] bg-white p-1">
      {arrow(-1)}
      <Menu label={`Период: ${title}`} width="260px" className="press flex h-11 max-w-full items-center gap-2 rounded-2xl bg-white px-3 text-[18px] font-black" button={(open) => <><span className="truncate">{title}</span><Icon name="down" size={18} weight={3} className={`shrink-0 text-pine ${open ? 'rotate-180' : ''}`} /></>}>
        {(close) => {
          const item = (period: Period, label: string) => <MenuItem key={label} on={periodTitle(period) === title} onClick={() => { close(); onPick(period) }}>{label}</MenuItem>
          return (
            <>
              {years.map((y) => item(wholeYear(y), `Цялата ${y}`))}
              <MenuItem onClick={() => { close(); setAsking(true) }}>От – до…</MenuItem>
              <MenuLine />
              {months.toReversed().map((m) => item(oneMonth(m), monthTitle(m)))}
            </>
          )
        }}
      </Menu>
      {arrow(1)}
      {asking && <FromToSheet months={months} value={value} onPick={onPick} onClose={() => setAsking(false)} />}
    </div>
  )
}

function FromToSheet({ months, value, onPick, onClose }: Props & { onClose: () => void }) {
  const inside = (m: string) => (m < months[0] ? months[0] : m > months[months.length - 1] ? months[months.length - 1] : m)
  const [from, setFrom] = useState(inside(value.from))
  const [to, setTo] = useState(inside(value.to))
  const save = async () => {
    // The other way round is clear enough.
    onPick(from <= to ? { from, to } : { from: to, to: from })
    return true
  }
  const field = (label: string, at: string, set: (month: string) => void) => (
    <label className="grid min-w-0 gap-1.5">
      <span className="text-[15px] font-extrabold">{label}</span>
      <select className="field min-w-0" value={at} onChange={(e) => set(e.target.value)}>
        {months.toReversed().map((m) => <option key={m} value={m}>{monthTitle(m)}</option>)}
      </select>
    </label>
  )
  return (
    <Sheet title="За кой период" onClose={onClose}>
      <SheetForm save={save} label="Покажи">
        {field('От', from, setFrom)}
        {field('До', to, setTo)}
      </SheetForm>
    </Sheet>
  )
}
