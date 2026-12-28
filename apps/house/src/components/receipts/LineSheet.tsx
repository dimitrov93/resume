'use client'

import { useState } from 'react'
import { UnitChips } from '@/components/shopping/UnitPrice'
import { Chips, Field, Sheet, SheetForm } from '@/components/ui'
import { guessAisle } from '@/lib/guess'
import type { Line } from '@/lib/receipt'
import { useStore } from '@/lib/store'
import { cap, optionsOf } from '@/lib/text'
import { AISLES } from '@/lib/types'
import { readMoney, readNumber, showNumber } from '@/lib/units'

/** Corrects one row of a receipt, or adds one that was not read. */
export function LineSheet({ line, onSave, onRemove, onClose }: { line?: Line; onSave: (line: Line) => void; onRemove?: () => void; onClose: () => void }) {
  const { say } = useStore()
  const [name, setName] = useState(line?.name ?? '')
  const [amount, setAmount] = useState(showNumber(line?.amount ?? 1))
  const [unit, setUnit] = useState(line?.unit ?? 'pc')
  const [cost, setCost] = useState(line?.cost == null ? '' : showNumber(line.cost))
  const [aisle, setAisle] = useState(line?.aisle ?? null)

  const save = async () => {
    const much = readNumber(amount)
    const paid = cost.trim() ? readMoney(cost) : null
    if (!name.trim() || much === null || (cost.trim() && paid === null)) {
      say(!name.trim() ? 'Напиши какъв е продуктът.' : much === null ? 'Провери количеството.' : 'Провери цената.')
      return false
    }
    onSave({ id: line?.id ?? crypto.randomUUID(), name: cap(name.trim()), amount: much, unit, cost: paid, aisle: aisle ?? guessAisle(name) })
    return true
  }
  return (
    <Sheet title={line ? 'Ред от бележката' : 'Нов ред'} onClose={onClose}>
      <SheetForm save={save} label="Готово">
        <Field label="Продукт" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Количество" inputMode="decimal" maxLength={9} value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Field label="Платено общо, €" inputMode="decimal" maxLength={9} value={cost} onChange={(e) => setCost(e.target.value)} />
        </div>
        <UnitChips value={unit} onPick={setUnit} />
        <Chips label="Къде в магазина" options={optionsOf(AISLES)} value={aisle} onPick={setAisle} />
        {onRemove && <button type="button" className="delete-btn" onClick={(e) => { onRemove(); e.currentTarget.closest('dialog')?.close() }}>Махни реда</button>}
      </SheetForm>
    </Sheet>
  )
}
