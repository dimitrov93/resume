'use client'

import { useRef, useState } from 'react'
import { Icon } from '@/components/Icon'
import { LineSheet } from '@/components/receipts/LineSheet'
import { Chips, Field } from '@/components/ui'
import { isDate, todayIso, tripDay } from '@/lib/dates'
import { gapOf, sameShopping, savedBefore, sumOf, type Line, type Receipt } from '@/lib/receipt'
import { useStore } from '@/lib/store'
import { products } from '@/lib/text'
import { readMoney, showAmount, showMoney, showNumber } from '@/lib/units'
import { useSaveReceipt } from '@/lib/useSaveReceipt'

/** What was read, to be looked over and corrected before it is saved. `trip`: the shopping it was photographed for. */
export function Review({ receipt, photos, trip, onSaved, onAgain }: { receipt: Receipt; photos: File[]; trip: string | null; onSaved: () => void; onAgain: () => void }) {
  const { data, say } = useStore()
  const saveReceipt = useSaveReceipt()
  const [store, setStore] = useState(receipt.store)
  const [date, setDate] = useState(receipt.date)
  const [lines, setLines] = useState(receipt.lines)
  const [total, setTotal] = useState(receipt.total === null ? '' : showNumber(receipt.total))
  const [instead, setInstead] = useState(trip)
  const [sheet, setSheet] = useState<Line | 'new' | null>(null)
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)

  const paid = total.trim() ? readMoney(total) : null
  const gap = gapOf(lines, paid)
  const unknown = lines.filter((l) => l.cost === null).length
  const now: Receipt = { ...receipt, store: store.trim(), date, lines, total: paid }
  const good = isDate(date) && date <= todayIso()
  const same = good ? sameShopping(data.shopping_trips, date) : []

  const save = async () => {
    if (busy.current) return
    if (!good) return say('Провери датата.')
    if (total.trim() && paid === null) return say('Провери общата сума.')
    if (!lines.length) return say('Няма нито един продукт.')
    busy.current = true
    setSaving(true)
    const ok = await saveReceipt(now, photos, same.some((t) => t.id === instead) ? instead : null)
    busy.current = false
    setSaving(false)
    if (ok) onSaved()
  }

  return (
    <>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_164px] gap-3">
        <Field label="Магазин" maxLength={40} value={store} onChange={(e) => setStore(e.target.value)} />
        <Field label="Дата" type="date" max={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      {!receipt.dated && date === receipt.date && <p className="mx-1 mt-2 font-extrabold text-coral-ink">Датата не се чете, затова сложих днешната. Провери я.</p>}
      {good && savedBefore(data.shopping_trips, now) && <p className="mx-1 mt-2 font-extrabold text-coral-ink">Май вече си записал тази бележка.</p>}

      <section aria-label="Продукти" className="slip mt-4 bg-white px-4 pt-3 pb-7">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="whitespace-nowrap">{products(lines.length)}</h2>
          <span className="note">Докосни ред за поправка</span>
        </div>
        <ul className="mt-1">
          {lines.map((l, i) => (
            <li key={l.id} className="till-row border-b-2 border-dashed border-line" style={{ animationDelay: `${Math.min(i, 14) * 45}ms` }}>
              <button onClick={() => setSheet(l)} className="press flex min-h-[54px] w-full items-center gap-3 py-1.5 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold break-words">{l.name}</span>
                  {(l.unit !== 'pc' || l.amount !== 1) && <span className="note block">{showAmount(l.amount, l.unit)}</span>}
                </span>
                <span className={`shrink-0 font-black tabular-nums ${l.cost === null ? 'text-coral-ink' : ''}`}>{l.cost === null ? 'не се чете' : showMoney(l.cost)}</span>
              </button>
            </li>
          ))}
        </ul>
        <button onClick={() => setSheet('new')} className="press h-12 font-extrabold text-pine">+ Добави ред</button>
        <div className="mt-1 flex items-center justify-between gap-3 border-t-[3px] border-ink pt-3">
          <span className="text-[20px] font-black">Общо</span>
          <span className="flex items-center gap-2 text-[22px] font-black">
            <input aria-label="Обща сума в евро" inputMode="decimal" maxLength={9} placeholder={showNumber(sumOf(lines))} value={total} onChange={(e) => setTotal(e.target.value)} className="field w-[128px]! text-right text-[22px]! font-black! tabular-nums" />€
          </span>
        </div>
        {paid !== null && (
          <p className={`mt-2 flex items-center justify-end gap-1.5 text-right text-[15px] leading-5 font-extrabold ${gap ? 'text-honey-ink' : 'text-leaf-ink'}`}>
            {gap ? (
              <span>Редовете са с {showMoney(Math.abs(gap))} {gap > 0 ? 'повече. Може да е отстъпка накрая.' : `по-малко.${unknown ? ' Има ред без цена.' : ' Може да липсва продукт.'}`}</span>
            ) : (
              <><Icon name="check" size={18} weight={3.4} />Сборът излиза</>
            )}
          </p>
        )}
      </section>

      {same.length > 0 && (
        <div className="mt-5">
          <h2 className="mx-1 mb-2 text-[17px]!">За кое пазаруване е?</h2>
          <Chips label="За кое пазаруване е" options={[{ value: null as string | null, label: 'Ново' }, ...same.map((t) => ({ value: t.id as string | null, label: `„${t.name}“, ${tripDay(t.finished_at)}${t.total === null ? '' : `, ${showMoney(t.total)}`}` }))]} value={instead} onPick={setInstead} />
          {instead && <p className="note mx-1 mt-2">Бележката ще замени приблизителния запис от списъка.</p>}
        </div>
      )}

      <button onClick={() => void save()} disabled={saving} className="main-btn mt-5">{saving ? 'Записва се…' : 'Запиши в историята'}</button>
      <button onClick={onAgain} disabled={saving} className="press mt-2 h-11 w-full font-extrabold text-soft">Снимай отново</button>
      {sheet && (
        <LineSheet
          line={sheet === 'new' ? undefined : sheet}
          onSave={(line) => setLines((old) => (old.some((l) => l.id === line.id) ? old.map((l) => (l.id === line.id ? line : l)) : [...old, line]))}
          onRemove={sheet === 'new' ? undefined : () => setLines((old) => old.filter((l) => l.id !== sheet.id))}
          onClose={() => setSheet(null)}
        />
      )}
    </>
  )
}
