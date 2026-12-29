'use client'

import { useState } from 'react'
import { BillBars } from '@/components/house/BillBars'
import { BillSheet } from '@/components/house/BillSheet'
import { Icon } from '@/components/Icon'
import { Menu, MenuItem } from '@/components/Menu'
import { BackLink, Tile, TwoLines } from '@/components/ui'
import { SUBS, addMonths, averageOf, bigMoney, billLook, billOf, groupBills, isPartial, lastFull, monthTitle, monthWord, monthsOf, sumOf } from '@/lib/bills'
import { todayIso } from '@/lib/dates'
import { useStore } from '@/lib/store'
import type { Bill } from '@/lib/types'

/** How much more or less than the month before. */
function Change({ now, before, month }: { now: number; before: number; month: string }) {
  if (!now || !before) return null
  const part = Math.round(((now - before) / before) * 100)
  return <span className={`inline-block rounded-[13px] px-3 py-1 text-[15px] leading-5 font-extrabold ${part > 0 ? 'bg-coral-tint text-coral-ink' : part < 0 ? 'bg-leaf-tint text-leaf-ink' : 'bg-chip'}`}>{part ? `${part > 0 ? '+' : '−'}${Math.abs(part)}% от ${monthWord(month)}` : `колкото през ${monthWord(month)}`}</span>
}

const Fact = ({ label, value }: { label: string; value: number | null }) => (
  <div className="rounded-[20px] bg-white px-4 py-3"><dt className="note">{label}</dt><dd className="text-[22px] leading-7 font-black">{value === null ? 'няма' : bigMoney(value, false)}</dd></div>
)

export default function BillsPage() {
  const { bills } = useStore().data
  const today = todayIso()
  /** The open bill; null = all of them. */
  const [name, setName] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [sheet, setSheet] = useState<'new' | Bill | null>(null)
  const month = picked ?? lastFull(bills, today)
  const partial = (m: string) => !name && isPartial(bills, m, today)

  const shown = name ? bills.filter((b) => billOf(b) === name) : bills
  const inMonth = shown.filter((b) => b.month === month)
  const sumIn = (m: string) => sumOf(shown.filter((b) => b.month === m))
  const year = month.slice(0, 4)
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
          <p className="mx-1 mt-4 flex flex-wrap items-baseline gap-x-2.5"><b className="text-[42px] leading-[46px] font-black tabular-nums">{inMonth.length ? bigMoney(sumIn(month)) : 'Няма'}</b><span className="note">{monthTitle(month)}</span></p>
          <p className="mx-1 mt-1.5 min-h-7">{partial(month) && inMonth.length ? <span className="inline-block rounded-[13px] bg-chip px-3 py-1 text-[15px] leading-5 font-extrabold">още не е пълен</span> : <Change now={sumIn(month)} before={sumIn(addMonths(month, -1))} month={addMonths(month, -1)} />}</p>
          <BillBars months={monthsOf(bills, today).map((m) => ({ month: m, sum: sumIn(m), partial: partial(m) }))} picked={month} onPick={setPicked} />
          <dl className="mt-3 grid grid-cols-2 gap-2.5">
            <Fact label={`Общо за ${year}`} value={sumOf(shown.filter((b) => b.month.startsWith(year)))} />
            <Fact label={name ? 'Средна сметка' : 'Средно на месец'} value={averageOf(shown, partial)} />
          </dl>
          {inMonth.length > 0 && (
            <>
              <h2 className="mx-1 mt-5 mb-2">{name ? monthTitle(month) : 'За какво'}</h2>
              <ul className="card divide-y-2 divide-ground px-4 py-1">
                {name
                  ? inMonth.toSorted((a, b) => b.amount - a.amount).map((b) => (
                      <li key={b.id}>
                        <button aria-label={`Промени ${b.name}, ${bigMoney(b.amount)}`} onClick={() => setSheet(b)} className="press flex min-h-[58px] w-full items-center gap-3 py-2 text-left">
                          <TwoLines title={b.name} />
                          <b className="font-black tabular-nums">{bigMoney(b.amount)}</b>
                          <Icon name="pencil" size={18} className="shrink-0 text-soft" />
                        </button>
                      </li>
                    ))
                  : groupBills(inMonth, billOf).map((g) => (
                      <li key={g.name}>
                        <button onClick={() => open(g.name)} className="press flex min-h-[62px] w-full items-center gap-3 py-2 text-left">
                          <Tile {...billLook(g.name)} />
                          <TwoLines title={g.name} />
                          <b className="font-black tabular-nums">{bigMoney(g.sum)}</b>
                        </button>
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
      {sheet && <BillSheet bill={sheet === 'new' ? undefined : sheet} name={name ?? undefined} month={sheet === 'new' && !picked ? `${today.slice(0, 7)}-01` : month} onSaved={setPicked} onClose={() => setSheet(null)} />}
    </main>
  )
}
