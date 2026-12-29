'use client'

import { useState } from 'react'
import { Chips, Field, Sheet, SheetForm } from '@/components/ui'
import { SUBS, addMonths, monthTitle } from '@/lib/bills'
import { todayIso } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { cap } from '@/lib/text'
import type { Bill } from '@/lib/types'
import { readMoney, showMoney } from '@/lib/units'

const USUAL = ['Ток', 'Вода', 'Интернет', 'Телефон']
const OTHER = 'Друго'

type Props = { bill?: Bill; /** The bill that is open on the page. */ name?: string; month: string; onSaved: (month: string) => void; onClose: () => void }

export function BillSheet({ bill, name: open, month: first, onSaved, onClose }: Props) {
  const { data, add, edit, remove, say } = useStore()
  const now = `${todayIso().slice(0, 7)}-01`
  // What is no longer paid is not offered.
  const names = [...new Set([...data.bills.filter((b) => !b.subscription && b.month >= addMonths(now, -6)).map((b) => b.name).reverse(), ...USUAL, ...(open && open !== SUBS ? [open] : [])])]
  const [kind, setKind] = useState(open ?? names[0])
  const [own, setOwn] = useState(bill?.name ?? '')
  const [amount, setAmount] = useState(bill ? String(bill.amount).replace('.', ',') : '')
  const [month, setMonth] = useState(bill?.month ?? first)
  const subscription = bill ? bill.subscription : kind === SUBS
  const asks = !!bill || kind === SUBS || kind === OTHER
  const name = cap((asks ? own : kind).trim())
  const before = data.bills.find((b) => b.subscription === subscription && b.name === name && b.id !== bill?.id)
  const months = [...new Set([month, ...Array.from({ length: 24 }, (_, i) => addMonths(now, -i))])].sort().reverse()

  const save = async () => {
    const sum = readMoney(amount)
    if (!name || !sum) {
      say(name ? 'Напиши сумата.' : 'Напиши за какво е.')
      return false
    }
    const row = { name, subscription, month, amount: sum }
    const ok = bill ? await edit('bills', bill.id, row) : !!(await add('bills', row))
    if (ok) onSaved(month)
    return ok
  }
  return (
    <Sheet title={bill ? 'Сметка' : 'Нова сметка'} onClose={onClose}>
      <SheetForm save={save} remove={bill && (() => remove('bills', bill.id))}>
        {!bill && <Chips label="За какво" options={[...names, SUBS, OTHER].map((n) => ({ value: n, label: n === SUBS ? 'Абонамент' : n }))} value={kind} onPick={setKind} />}
        {asks && (
          <>
            <Field label={subscription ? 'Кой абонамент' : 'За какво'} list="bill-names" maxLength={60} value={own} onChange={(e) => setOwn(e.target.value)} />
            <datalist id="bill-names">{[...new Set(data.bills.filter((b) => b.subscription === subscription).map((b) => b.name))].map((n) => <option key={n} value={n} />)}</datalist>
          </>
        )}
        <Field label="Сума в евро" inputMode="decimal" maxLength={9} placeholder={before ? `последно ${showMoney(before.amount)}` : '0,00'} value={amount} onChange={(e) => setAmount(e.target.value)} />
        <label className="grid min-w-0 gap-1.5">
          <span className="text-[15px] font-extrabold">За месец</span>
          <select className="field min-w-0" value={month} onChange={(e) => setMonth(e.target.value)}>
            {months.map((m) => <option key={m} value={m}>{monthTitle(m)}</option>)}
          </select>
        </label>
      </SheetForm>
    </Sheet>
  )
}
