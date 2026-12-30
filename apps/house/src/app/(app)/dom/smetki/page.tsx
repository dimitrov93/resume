'use client'

import { useState } from 'react'
import { BillActions } from '@/components/house/BillActions'
import { BillBars } from '@/components/house/BillBars'
import { BillSheet } from '@/components/house/BillSheet'
import { CalendarSheet } from '@/components/house/CalendarSheet'
import { Icon } from '@/components/Icon'
import { Menu, MenuItem } from '@/components/Menu'
import { BackLink, Tile, TwoLines } from '@/components/ui'
import { SUBS, addMonths, averageOf, bigMoney, billLook, billOf, changeIn, groupBills, isIn, isPartial, isYear, missingIn, monthTitle, monthWord, monthsOf, oneMonth, periodTitle, sumOf, wholeYear, type Period } from '@/lib/bills'
import { todayIso } from '@/lib/dates'
import { useStore } from '@/lib/store'
import type { Bill } from '@/lib/types'
import { useHold } from '@/lib/useHold'

const months = (n: number) => (n === 1 ? '1 месец' : `${n} месеца`)
/** "кредит, ток и вода"; СОТ stays in capitals. */
const listed = (names: string[]) => names.map((n) => (n === n.toUpperCase() ? n : n.toLowerCase())).join(', ').replace(/, ([^,]*)$/, ' и $1')

/** One of the bills in the list; holding it shows how to remove it. */
function BillRow({ name, note, sum, onOpen, onHold }: { name: string; note: string; sum: number; onOpen: () => void; onHold: () => void }) {
  return (
    <button onClick={onOpen} {...useHold(onHold)} className="press flex min-h-[64px] w-full items-center gap-3 py-2 text-left select-none [-webkit-touch-callout:none]">
      <Tile {...billLook(name)} />
      <TwoLines title={name} note={note} />
      <b className="font-black tabular-nums">{bigMoney(sum)}</b>
    </button>
  )
}

export default function BillsPage() {
  const { bills, monthly_bills } = useStore().data
  const today = todayIso()
  const now = `${today.slice(0, 7)}-01`
  /** The open bill; null = all of them. */
  const [name, setName] = useState<string | null>(null)
  const known = monthsOf(bills, today)
  const [picked, setPicked] = useState<Period | null>(null)
  const [sheet, setSheet] = useState<{ bill?: Bill; name?: string; month: string } | null>(null)
  const [calendar, setCalendar] = useState(false)
  /** The bill whose removing is open. */
  const [actions, setActions] = useState<string | null>(null)
  const period = picked ?? wholeYear(today.slice(0, 4))
  const month = period.to
  const single = period.from === period.to
  const year = month.slice(0, 4)

  const shown = name ? bills.filter((b) => billOf(b) === name) : bills
  const inPeriod = shown.filter((b) => isIn(period, b.month))
  const sumIn = (m: string) => sumOf(shown.filter((b) => b.month === m))
  const partial = (m: string) => !name && isPartial(bills, m, today)
  const missing = single && !name ? missingIn(bills, month, today) : []
  const names = groupBills(bills, billOf).map((g) => g.name)
  const paid = new Set(inPeriod.map((b) => b.month))
  const change = single ? changeIn(shown, month) : null

  const about = () => {
    if (!single) {
      if (!paid.size) return 'няма въведени сметки'
      const some = [...paid].some(partial)
      const average = averageOf(inPeriod, partial)
      return `${name ? 'платено в' : 'за'} ${months(paid.size)}${average === null ? '' : `, средно ${bigMoney(average, false)}${some ? ' за пълен месец' : ''}`}`
    }
    if (!inPeriod.length) return month > now ? 'този месец още не е дошъл' : month === now ? 'месецът още тече, няма въведени сметки' : 'няма въведени сметки'
    if (missing.length) return `Още не е пълен. ${missing.length > 1 ? 'Липсват' : 'Липсва'} ${listed(missing)}.`
    if (!change) return ''
    const before = monthWord(addMonths(month, -1))
    if (Math.abs(change.by) < 1) return `колкото през ${before}`
    return `с ${bigMoney(Math.abs(change.by), false)} ${change.by > 0 ? 'повече' : 'по-малко'} от ${before}${name ? '' : `, най-вече заради „${change.most}“`}`
  }
  const rowNote = (bill: string, rows: Bill[]) => {
    if (!single) {
      const n = new Set(rows.map((b) => b.month)).size
      return `${months(n)}${n > 1 ? ` по ~${bigMoney(sumOf(rows) / n, false)}` : ''}`
    }
    if (monthly_bills.some((m) => !m.subscription && m.name === bill)) return 'еднаква всеки месец'
    const before = sumOf(bills.filter((b) => billOf(b) === bill && b.month === addMonths(month, -1)))
    return !before ? 'не е всеки месец' : Math.abs(before - sumOf(rows)) < 0.5 ? 'колкото миналия месец' : `миналия месец ${bigMoney(before)}`
  }
  const open = (to: string | null) => {
    setName(to)
    window.scrollTo(0, 0)
  }

  return (
    <main className="page">
      <div className="flex items-center gap-3">
        {name ? <button aria-label="Към всички сметки" onClick={() => open(null)} className="press grid size-12 shrink-0 place-items-center rounded-2xl bg-white"><Icon name="back" size={22} weight={2.6} /></button> : <BackLink href="/dom" label="Към дома" />}
        <h1 className={`min-w-0 flex-1 truncate ${name && name.length > 10 ? 'text-[26px]!' : ''}`}>{name ?? 'Сметки'}</h1>
        {bills.length > 0 && <button aria-label="Избери месец, година или период" aria-haspopup="dialog" onClick={() => setCalendar(true)} className="press grid size-12 shrink-0 place-items-center rounded-[18px] bg-white text-pine"><Icon name="calendar" size={24} weight={2.4} /></button>}
      </div>

      {bills.length ? (
        <>
          <section className="mt-4 rounded-[26px] bg-white px-2.5 pt-3.5 pb-2">
            <div aria-live="polite" className="min-h-[116px] px-2">
              <h2 className="text-[18px]! leading-6!">{isYear(period) ? `Цялата ${periodTitle(period)}` : periodTitle(period)}</h2>
              <p className="text-[42px] leading-[48px] font-black tabular-nums">{inPeriod.length ? bigMoney(sumOf(inPeriod)) : 'Няма'}</p>
              <p className={`note mt-0.5 ${missing.length && inPeriod.length ? 'text-honey-ink!' : ''}`}>{about()}</p>
            </div>
            <BillBars months={Array.from({ length: 12 }, (_, i) => addMonths(`${year}-01-01`, i)).map((m) => ({ month: m, sum: sumIn(m), partial: partial(m) }))} picked={period} onPick={(m) => setPicked(single && m === month ? wholeYear(year) : oneMonth(m))} />
          </section>

          <div className="mt-4 mb-2 flex min-h-11 items-center gap-2">
            <h2 className="mx-1 min-w-0 flex-1 truncate">{name ? 'Плащания' : 'За какво'}</h2>
            {name && <button aria-label={`Махни ${name}`} aria-haspopup="dialog" onClick={() => setActions(name)} className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-white text-late"><Icon name="trash" size={22} /></button>}
            {names.length > 1 && (
              <Menu label="Избери сметка" width="270px" className="press flex h-11 max-w-[180px] items-center gap-1.5 rounded-2xl bg-white pr-3 pl-4 text-[16px] font-extrabold text-pine" button={(on) => <><span className="truncate">{name ?? 'Всички'}</span><Icon name="down" size={18} weight={3} className={`shrink-0 ${on ? 'rotate-180' : ''}`} /></>}>
                {(close) => [null, ...names].map((n) => (
                  <MenuItem key={n ?? ''} icon={n ? billLook(n).icon : 'receipt'} on={n === name} onClick={() => { close(); open(n) }}>{n ?? 'Всички'}</MenuItem>
                ))}
              </Menu>
            )}
          </div>
          {inPeriod.length + missing.length ? (
            <ul className="card divide-y-2 divide-ground px-4 py-1">
              {name
                ? inPeriod.toSorted((a, b) => b.month.localeCompare(a.month) || b.amount - a.amount).map((b) => (
                    <li key={b.id}>
                      <button aria-label={`Промени ${b.name}, ${monthTitle(b.month)}, ${bigMoney(b.amount)}`} onClick={() => setSheet({ bill: b, month: b.month })} className="press flex min-h-[58px] w-full items-center gap-3 py-2 text-left">
                        <TwoLines title={b.subscription ? b.name : monthTitle(b.month)} note={!single && b.subscription && monthTitle(b.month)} />
                        <b className="font-black tabular-nums">{bigMoney(b.amount)}</b>
                        <Icon name="pencil" size={18} className="shrink-0 text-soft" />
                      </button>
                    </li>
                  ))
                : groupBills(inPeriod, billOf).map((g) => (
                    <li key={g.name}>
                      <BillRow name={g.name} note={rowNote(g.name, g.rows)} sum={g.sum} onOpen={() => open(g.name)} onHold={() => setActions(g.name)} />
                    </li>
                  ))}
              {missing.map((n) => (
                <li key={n} className="flex min-h-[64px] items-center gap-3 py-2">
                  <Tile icon={billLook(n).icon} tint="border-2 border-dashed border-honey text-honey-ink" />
                  <TwoLines title={n} note="още не е въведено" />
                  <button aria-label={`Добави ${n}`} onClick={() => setSheet({ name: n, month })} className="press h-11 shrink-0 rounded-[14px] bg-honey-tint px-3.5 text-[15px] font-extrabold text-honey-ink">Добави</button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mx-1 text-soft">Тук няма нищо платено.</p>
          )}
        </>
      ) : (
        <p className="mx-1 mt-4 text-soft">Запиши тока, водата и другите сметки, и ще виждаш всеки месец колко отива за къщата.</p>
      )}

      <div className="foot"><button className="main-btn" onClick={() => setSheet({ name: name ?? undefined, month: single && month <= now ? month : now })}>{name === SUBS ? 'Добави абонамент' : 'Добави сметка'}</button></div>
      {calendar && <CalendarSheet years={[...new Set(known.map((m) => m.slice(0, 4)))]} value={period} sumIn={sumIn} partial={partial} onPick={setPicked} onClose={() => setCalendar(false)} />}
      {actions && <BillActions name={actions} period={period} onGone={() => open(null)} onClose={() => setActions(null)} />}
      {sheet && <BillSheet {...sheet} onSaved={(m) => setPicked(oneMonth(m))} onClose={() => setSheet(null)} />}
    </main>
  )
}
