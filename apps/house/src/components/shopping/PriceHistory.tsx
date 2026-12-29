'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { StoreLogo } from '@/components/shopping/StoreLogo'
import { Chips, Sheet } from '@/components/ui'
import { CHAINS, CHAIN_IDS, type Chain } from '@/lib/catalog'
import { addDays, daysUntil, shortDate, todayIso } from '@/lib/dates'
import { hasHistory, lineOf, priceOn, showDiff, spanOf, stepsOf, summaryOf, type HistoryOf, type PricePoint } from '@/lib/history'
import { showMoney, showPrice, type Unit } from '@/lib/units'
import { useHistory, type History } from '@/lib/usePrices'

/** The newest changes; the rest are in the line. */
const ROWS = 8
const [WIDTH, HEIGHT] = [320, 132]

/** "−25%" in green when it became cheaper, in red when dearer. */
export const Diff = ({ diff }: { diff: number }) => (
  <span className={`shrink-0 rounded-full px-2.5 text-[15px] leading-7 font-black tabular-nums ${diff < 0 ? 'bg-leaf-tint text-leaf-ink' : 'bg-coral-tint text-coral-ink'}`}>{showDiff(diff)}</span>
)

/** The price in steps up to today. Dragging along it tells the price of any day. */
function Line({ points, unit }: { points: PricePoint[]; unit: Unit }) {
  const today = todayIso()
  const { start, days } = spanOf(points, today)
  const [back, setBack] = useState(0)
  const steps = stepsOf(points, today, WIDTH, HEIGHT)
  const day = addDays(today, -back)
  const here = priceOn(points, day)
  const step = steps[points.indexOf(here)]
  const x = 6 + ((days - back) / days) * (WIDTH - 12)
  const line = lineOf(steps)
  return (
    <>
      <p className="flex items-baseline gap-2.5" aria-live="polite">
        <b className="text-[34px] leading-10 font-black tabular-nums">{showPrice(here.price, unit)}</b>
        <span className="text-soft">{back ? `на ${shortDate(day)}` : 'днес'}{here.promo && ', промоция'}</span>
      </p>
      <div className="relative mt-2">
        <svg aria-hidden viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block w-full overflow-visible">
          {/* It fades out, because the bottom is the lowest price and not zero. */}
          <linearGradient id="price-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--color-leaf)" stopOpacity={0.3} /><stop offset="1" stopColor="var(--color-leaf)" stopOpacity={0} /></linearGradient>
          <path d={`${line}V${HEIGHT}H${steps[0].from}Z`} fill="url(#price-fade)" />
          <path d={line} pathLength={1} fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="price-line stroke-pine" />
          {back > 0 && <path d={`M${x} 0V${HEIGHT}`} strokeWidth={1.5} className="stroke-edge" />}
          <circle cx={x} cy={step.y} r={6.5} strokeWidth={3} className="fill-sun stroke-white" />
        </svg>
        <input type="range" min={0} max={days} value={days - back} onChange={(e) => setBack(days - Number(e.target.value))} aria-label="Ден" aria-valuetext={`${shortDate(day)}: ${showPrice(here.price, unit)}`} className="price-drag absolute inset-0 size-full" />
      </div>
      <p className="note mt-1.5 flex justify-between"><span>{shortDate(start)}</span><span>Плъзни по линията</span><span>днес</span></p>
    </>
  )
}

function PriceSheet({ history, chain: first, onClose }: { history: History; chain: Chain | null; onClose: () => void }) {
  const chains = CHAIN_IDS.filter((c) => history.points.some((p) => p.chain === c))
  const [chain, setChain] = useState(first && chains.includes(first) ? first : chains[0])
  const points = history.points.filter((p) => p.chain === chain)
  const { low, high, changes } = summaryOf(points)
  const { unit } = history
  return (
    <Sheet title="Цената по дни" onClose={onClose}>
      <p className="mb-3 flex items-center gap-3 font-extrabold"><StoreLogo chain={chain} size={40} /><span className="min-w-0 break-words">{history.title}</span></p>
      {chains.length > 1 && <div className="mb-4"><Chips label="Магазин" options={chains.map((c) => ({ value: c, label: CHAINS[c] }))} value={chain} onPick={setChain} /></div>}
      <Line key={chain} points={points} unit={unit} />
      {changes ? (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-2.5">
            {[['Най-ниска', low], ['Най-висока', high]].map(([label, p]) => {
              const point = p as PricePoint
              return <div key={label as string} className="rounded-[18px] bg-ground px-3.5 py-2.5"><dt className="note">{label as string}</dt><dd className="text-[20px] leading-6 font-black tabular-nums">{showMoney(point.price)}<span className="note block font-semibold">от {shortDate(point.day)}</span></dd></div>
            })}
          </dl>
          <h3 className="mt-5 mb-1 text-[18px] font-black">Промени</h3>
          <ul>
            {points.slice(1).map((p, i) => ({ ...p, old: points[i].price })).toReversed().slice(0, ROWS).map((p) => (
              <li key={p.day} className="flex min-h-12 items-center gap-3 border-t-2 border-ground py-1.5 first:border-0">
                <span className="min-w-0 flex-1 font-extrabold">{shortDate(p.day)}{p.promo && <span className="note block font-semibold">промоция</span>}</span>
                <span className="text-right tabular-nums"><s className="mr-2 text-[15px] text-soft" aria-label={`преди ${showMoney(p.old)}`}>{showMoney(p.old)}</s><b className="font-black">{showMoney(p.price)}</b></span>
                <Diff diff={(p.price - p.old) / p.old} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-4 text-soft">Цената не е мърдала от {shortDate(points[0].day)}.</p>
      )}
    </Sheet>
  )
}

/** Loads the history of a product and opens it at once, for lists of products. */
export function OpenHistory({ of, chain, onClose }: { of: HistoryOf; chain: Chain; onClose: () => void }) {
  const history = useHistory(of)
  return history && <PriceSheet history={history} chain={chain} onClose={onClose} />
}

/** A row with the price as a small line, which opens the whole history. Nothing for products without one. */
export function PriceTrend({ of, chain = null }: { of: HistoryOf; chain?: Chain | null }) {
  const [asked] = useState(of)
  const history = useHistory(asked)
  const [open, setOpen] = useState(false)
  if (!hasHistory(asked)) return null
  // Its place is kept, so the form does not jump when it loads.
  if (!history) return <div className="h-14 rounded-[18px] bg-ground" />
  const main = chain ?? history.chain
  const own = history.points.filter((p) => p.chain === main)
  const points = own.length ? own : history.points.filter((p) => p.chain === history.points[0].chain)
  const { changes } = summaryOf(points)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="press flex h-14 w-full items-center gap-3 rounded-[18px] bg-ground px-4 text-left">
        <span className="min-w-0 flex-1 font-extrabold">Цената по дни<span className="note block font-semibold">{changes ? `последна промяна ${shortDate(points[points.length - 1].day)}` : daysUntil(points[0].day) ? `същата от ${shortDate(points[0].day)}` : 'следи се от днес'}</span></span>
        <svg aria-hidden width={84} height={34} viewBox="0 0 84 34" className="shrink-0"><path d={lineOf(stepsOf(points, todayIso(), 84, 34, 3))} fill="none" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="stroke-leaf" /></svg>
        <Icon name="down" size={18} weight={2.8} className="shrink-0 -rotate-90 text-soft" />
      </button>
      {open && <PriceSheet history={history} chain={points[0].chain} onClose={() => setOpen(false)} />}
    </>
  )
}
