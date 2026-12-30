'use client'

import { useState } from 'react'
import { BillActions } from '@/components/house/BillActions'
import { BillBars } from '@/components/house/BillBars'
import { BillSheet } from '@/components/house/BillSheet'
import { PeriodPick } from '@/components/house/PeriodPick'
import { Icon } from '@/components/Icon'
import { Menu, MenuItem } from '@/components/Menu'
import { BackLink, Tile, TwoLines } from '@/components/ui'
import { SUBS, addMonths, averageOf, bigMoney, billLook, billOf, groupBills, isIn, isPartial, lastFull, monthShort, monthTitle, monthWord, monthsOf, oneMonth, periodTitle, sumOf, wholeYear, type Period } from '@/lib/bills'
import { todayIso } from '@/lib/dates'
import { useHold } from '@/lib/useHold'
import { useStore } from '@/lib/store'
import type { Bill } from '@/lib/types'

/** How much more or less than the month before. */
function Change({ now, before, month }: { now: number; before: number; month: string }) {
  if (!now || !before) return null
  const part = Math.round(((now - before) / before) * 100)
  return <span className={`inline-block rounded-[13px] px-3 py-1 text-[15px] leading-5 font-extrabold ${part > 0 ? 'bg-coral-tint text-coral-ink' : part < 0 ? 'bg-leaf-tint text-leaf-ink' : 'bg-chip'}`}>{part ? `${part > 0 ? '+' : '−'}${Math.abs(part)}% от ${monthWord(month)}` : `колкото през ${monthWord(month)}`}</span>
}

/** One number; with `onOpen` a tap shows what it is made of. */
function Fact({ label, value, onOpen }: { label: string; value: number | null; onOpen?: () => void }) {
  const sum = value === null ? 'няма' : bigMoney(value, false)
  return (
    <div className="relative rounded-[20px] bg-white px-4 py-3">
      <dt className="note">{label}</dt>
      <dd className="text-[22px] leading-7 font-black">{onOpen ? <button onClick={onOpen} className="flex w-full items-center justify-between after:absolute after:inset-0 after:rounded-[20px]">{sum}<Icon name="back" size={18} weight={2.8} className="rotate-180 text-pine" /></button> : sum}</dd>
    </div>
  )
}

/** One of the bills in the list; holding it shows how to remove it. */
function BillRow({ name, sum, onOpen, onHold }: { name: string; sum: number; onOpen: () => void; onHold: () => void }) {
  return (
    <button onClick={onOpen} {...useHold(onHold)} className="press flex min-h-[62px] w-full items-center gap-3 py-2 text-left [-webkit-touch-callout:none]">
      <Tile {...billLook(name)} />
      <TwoLines title={name} />
      <b className="font-black tabular-nums">{bigMoney(sum)}</b>
    </button>
  )
}

export default function BillsPage() {
  const { bills } = useStore().data
  const today = todayIso()
  /** The open bill; null = all of them. */
  const [name, setName] = useState<string | null>(null)
  const [picked, setPicked] = useState<Period | null>(null)
  const [sheet, setSheet] = useState<'new' | Bill | null>(null)
  /** The bill whose removing is open. */
  const [actions, setActions] = useState<string | null>(null)
  const period = picked ?? oneMonth(lastFull(bills, today))
  const month = period.to
  const single = period.from === period.to
  const months = monthsOf(bills, today)
  const partial = (m: string) => !name && isPartial(bills, m, today)

  const shown = name ? bills.filter((b) => billOf(b) === name) : bills
  const inPeriod = shown.filter((b) => isIn(period, b.month))
  const sumIn = (m: string) => sumOf(shown.filter((b) => b.month === m))
  const year = month.slice(0, 4)
  const paid = months.map((m) => ({ month: m, sum: sumIn(m) })).filter((m) => isIn(period, m.month) && m.sum)
  const top = paid.toSorted((a, b) => b.sum - a.sum)[0]
  const names = groupBills(bills, billOf).map((g) => g.name)
  const open = (to: string | null) => {
    setName(to)
    window.scrollTo(0, 0)
  }

  return (
    <main className="page">
      <div className="flex items-center gap-3">
        {name ? <button aria-label="Към всички сметки" onClick={() => open(null)} className="press grid size-12 shrink-0 place-items-center rounded-2xl bg-white"><Icon name="back" size={22} weight={2.6} /></button> : <BackLink href="/dom" label="Към дома" />}
        <h1 className={`min-w-0 flex-1 truncate ${name && name.length > 10 ? 'text-[26px]!' : ''}`}>{name ?? 'Сметки'}</h1>
        {names.length > 1 && (
          <Menu label="Избери сметка" width="270px" className="press grid size-12 place-items-center rounded-[18px] bg-white text-pine aria-expanded:bg-pine aria-expanded:text-white" button={(on) => <Icon name={on ? 'close' : 'menu'} size={24} weight={2.8} />}>
            {(close) => [null, ...names].map((n) => (
              <MenuItem key={n ?? ''} icon={n ? billLook(n).icon : 'receipt'} on={n === name} onClick={() => { close(); open(n) }}>{n ?? 'Всички'}</MenuItem>
            ))}
          </Menu>
        )}
      </div>

      {bills.length ? (
        <>
          <PeriodPick months={months} value={period} onPick={setPicked} />
          <p className="mx-1 mt-3.5 text-[42px] leading-[46px] font-black tabular-nums">{inPeriod.length ? bigMoney(sumOf(inPeriod)) : 'Няма'}</p>
          <p className="mx-1 mt-1.5 min-h-7">
            {!single ? <span className="note">{paid.length === 1 ? 'за 1 месец' : `за ${paid.length} месеца`}</span> : partial(month) && inPeriod.length ? <span className="inline-block rounded-[13px] bg-chip px-3 py-1 text-[15px] leading-5 font-extrabold">още не е пълен</span> : <Change now={sumIn(month)} before={sumIn(addMonths(month, -1))} month={addMonths(month, -1)} />}
          </p>
          <BillBars months={months.map((m) => ({ month: m, sum: sumIn(m), partial: partial(m) }))} picked={period} onPick={(m) => setPicked(oneMonth(m))} />
          <dl className="mt-3 grid grid-cols-2 gap-2.5">
            {single ? <Fact label={`Общо за ${year}`} value={sumOf(shown.filter((b) => b.month.startsWith(year)))} onOpen={() => setPicked(wholeYear(year))} /> : <Fact label={top ? `Най-много, ${monthShort(top.month)}` : 'Най-много'} value={top?.sum ?? null} onOpen={top && (() => setPicked(oneMonth(top.month)))} />}
            <Fact label={name ? 'Средна сметка' : 'Средно на месец'} value={averageOf(single ? shown : inPeriod, partial)} />
          </dl>
          {name && (
            <div className="mt-4 mb-1 flex min-h-11 items-center justify-between gap-3">
              <h2 className="mx-1">{periodTitle(period)}</h2>
              <button aria-label={`Махни ${name}`} aria-haspopup="dialog" onClick={() => setActions(name)} className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-white text-late"><Icon name="trash" size={22} /></button>
            </div>
          )}
          {inPeriod.length > 0 && (
            <>
              {!name && <h2 className="mx-1 mt-5 mb-2">За какво</h2>}
              <ul className="card divide-y-2 divide-ground px-4 py-1">
                {name
                  ? inPeriod.toSorted((a, b) => b.month.localeCompare(a.month) || b.amount - a.amount).map((b) => (
                      <li key={b.id}>
                        <button aria-label={`Промени ${b.name}, ${monthTitle(b.month)}, ${bigMoney(b.amount)}`} onClick={() => setSheet(b)} className="press flex min-h-[58px] w-full items-center gap-3 py-2 text-left">
                          <TwoLines title={single || b.subscription ? b.name : monthTitle(b.month)} note={!single && b.subscription && monthTitle(b.month)} />
                          <b className="font-black tabular-nums">{bigMoney(b.amount)}</b>
                          <Icon name="pencil" size={18} className="shrink-0 text-soft" />
                        </button>
                      </li>
                    ))
                  : groupBills(inPeriod, billOf).map((g) => (
                      <li key={g.name}>
                        <BillRow name={g.name} sum={g.sum} onOpen={() => open(g.name)} onHold={() => setActions(g.name)} />
                      </li>
                    ))}
              </ul>
            </>
          )}
        </>
      ) : (
        <p className="mx-1 mt-4 text-soft">Запиши тока, водата и другите сметки, и ще виждаш всеки месец колко отива за къщата.</p>
      )}

      <div className="foot"><button className="main-btn" onClick={() => setSheet('new')}>{name === SUBS ? 'Добави абонамент' : 'Добави сметка'}</button></div>
      {actions && <BillActions name={actions} period={period} onGone={() => open(null)} onClose={() => setActions(null)} />}
      {sheet && <BillSheet bill={sheet === 'new' ? undefined : sheet} name={name ?? undefined} month={sheet === 'new' && !picked ? `${today.slice(0, 7)}-01` : month} onSaved={(m) => setPicked(oneMonth(m))} onClose={() => setSheet(null)} />}
    </main>
  )
}
