'use client'

import { useEffect, useRef, useState } from 'react'
import { Edge } from '@/components/shopping/Edge'
import { Diff, OpenHistory } from '@/components/shopping/PriceHistory'
import { StoreLogo } from '@/components/shopping/StoreLogo'
import { StorePicker } from '@/components/shopping/StoreMenu'
import { Loading, Segmented } from '@/components/ui'
import { CHAINS, type Chain } from '@/lib/catalog'
import { dayAndWeekday, shortDate } from '@/lib/dates'
import type { PriceDay, PriceMove } from '@/lib/history'
import { showMoney, showPrice, unitOfTitle } from '@/lib/units'
import { useMoves } from '@/lib/usePrices'

/** How many products are drawn at first and every time the end comes near. */
const PAGE = 40
/** The longest half of a bar. */
const TALL = 38

/** The days in a row that scrolls, newest at the right: up in red how many prices rose, down in green how many fell. */
export function DayStrip({ days, day, onPick }: { days: PriceDay[]; day: string; onPick: (day: string) => void }) {
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => { row.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' }) }, [day])
  const most = Math.max(1, ...days.flatMap((d) => [d.up, d.down]))
  // The Mondays have hundreds of changes; with the root the quiet days can be seen too.
  const tall = (n: number) => (n ? Math.max(4, Math.sqrt(n / most) * TALL) : 0)
  return (
    <div ref={row} role="group" aria-label="Ден" className="-mx-[18px] flex gap-1 overflow-x-auto px-[18px] pb-1 [scrollbar-width:none]">
      {days.map((d) => {
        const { day: number, weekday } = dayAndWeekday(`${d.day}T12:00:00`)
        return (
          <button key={d.day} aria-pressed={d.day === day} aria-label={`${shortDate(d.day)}: ${d.down} надолу, ${d.up} нагоре`} onClick={() => onPick(d.day)} className="press w-11 shrink-0 rounded-[18px] pt-2 pb-1.5 text-center aria-pressed:bg-white">
            <span className="flex items-end justify-center" style={{ height: TALL }}><span className="w-3 rounded-t-[4px] bg-coral" style={{ height: tall(d.up) }} /></span>
            <span className="mt-0.5 flex items-start justify-center" style={{ height: TALL }}><span className="w-3 rounded-b-[4px] bg-leaf" style={{ height: tall(d.down) }} /></span>
            <b className="mt-1 block text-[17px] leading-5 font-black">{number}</b>
            <span className="block text-[14px] leading-4 text-soft">{number === 1 || d === days[0] ? shortDate(d.day).split(' ')[1] : weekday}</span>
          </button>
        )
      })}
    </div>
  )
}

/** What the stores changed on a day. */
export function StoreMoves({ day }: { day: PriceDay }) {
  const [down, setDown] = useState(true)
  const [chain, setChain] = useState<Chain | null>(null)
  const [more, setMore] = useState({ for: '', count: PAGE })
  const [open, setOpen] = useState<PriceMove | null>(null)
  const result = useMoves(day.day, down, chain)
  const view = [day.day, down, chain].join('|')
  const shown = more.for === view ? more.count : PAGE
  return (
    <section>
      <div className="mx-1 mt-6 mb-2.5 flex items-center justify-between gap-3">
        <h2 className="min-w-0">В магазините</h2>
        <StorePicker groupId={null} store={chain} onPick={setChain} />
      </div>
      <Segmented label="Посока" options={[{ value: true, label: chain ? 'Поевтиняха' : `Поевтиняха ${day.down}` }, { value: false, label: chain ? 'Поскъпнаха' : `Поскъпнаха ${day.up}` }]} value={down} onPick={setDown} />
      {!result ? (
        <Loading className="mt-3 h-60 rounded-[24px] bg-white/70" />
      ) : result.moves.length ? (
        <ul className="card mt-3 px-4 py-1">
          {result.moves.slice(0, shown).map((m) => (
            <li key={`${m.chain} ${m.key}`} className="border-t-2 border-ground first:border-0">
              <button onClick={() => setOpen(m)} className="press flex min-h-16 w-full items-center gap-3 py-2 text-left">
                <StoreLogo chain={m.chain} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold break-words">{m.title}</span>
                  <span className="note block"><b className="text-ink tabular-nums">{showPrice(m.price, unitOfTitle(m.title, m.category))}</b> <s aria-label={`преди ${showMoney(m.old)}`} className="tabular-nums">{showMoney(m.old)}</s>{m.promo && ' промоция'}</span>
                </span>
                <Diff diff={m.diff} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mx-1 mt-3 text-soft">{result.failed ? 'Цените не се заредиха. Провери връзката.' : `Нищо не е ${down ? 'поевтиняло' : 'поскъпнало'}${chain ? ` в ${CHAINS[chain]}` : ''}.`}</p>
      )}
      {result && result.moves.length > shown && <Edge key={shown} onNear={() => setMore({ for: view, count: shown + PAGE })} />}
      {open && <OpenHistory of={{ key: open.key }} chain={open.chain} onClose={() => setOpen(null)} />}
    </section>
  )
}
