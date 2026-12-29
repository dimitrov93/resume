'use client'

import { useState } from 'react'
import type { Chain, Product } from '@/lib/catalog'
import { useStore } from '@/lib/store'
import { sourceLine } from '@/lib/source'
import { keysOf } from '@/lib/text'
import type { Found } from '@/lib/storePrice'
import { UNITS, readNumber, showNumber, showPrice, type Unit } from '@/lib/units'
import { useProductSettings } from '@/lib/useProductSettings'
import { PriceTrend } from '@/components/shopping/PriceHistory'
import { Chips, Field, Sheet, SheetForm } from '@/components/ui'

export const UnitChips = ({ value, onPick }: { value: Unit; onPick: (unit: Unit) => void }) => (
  <Chips label="Мярка" options={keysOf(UNITS).map((unit) => ({ value: unit, label: UNITS[unit].name }))} value={value} onPick={onPick} />
)
export const PriceField = ({ unit, ...input }: { unit: Unit } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <Field label={`Цена за 1 ${UNITS[UNITS[unit].per].short} в евро`} inputMode="decimal" placeholder="не е нужна" maxLength={9} {...input} />
)

/** Changes how a product is sold and its price. `unit` and `found` are what the stores say. */
export function ProductSheet({ product, unit: storeUnit, found, chain, onClose }: { product: Product; unit: Unit; found: Found | null; /** The store it is looked at in. */ chain: Chain | null; onClose: () => void }) {
  const storePrice = found?.price ?? null
  const { say } = useStore()
  const { settle, change, forget } = useProductSettings()
  const now = settle(product.key, storeUnit, storePrice)
  const [unit, setUnit] = useState(now.unit)
  const [price, setPrice] = useState(now.price === null ? '' : showNumber(now.price))

  const pick = (next: Unit) => {
    if (UNITS[next].per !== UNITS[unit].per) {
      const known = UNITS[next].per === UNITS[now.unit].per ? now.price : UNITS[next].per === UNITS[storeUnit].per ? storePrice : null
      setPrice(known === null ? '' : showNumber(known))
    }
    setUnit(next)
  }
  const save = async () => {
    const typed = price.trim() ? readNumber(price) : null
    if (price.trim() && typed === null) {
      say('Провери цената.')
      return false
    }
    const fromStore = UNITS[unit].per === UNITS[storeUnit].per ? storePrice : null
    // The same price as the store's is not a choice; leave it to change with the store.
    const own = typed === fromStore ? null : typed
    return change(product.key, unit, own, fromStore === null ? null : found)
  }
  return (
    <Sheet title="Мярка и цена" onClose={onClose}>
      <SheetForm save={save}>
        <p className="font-extrabold break-words">{product.title}</p>
        <PriceTrend of={{ key: product.key, from: found?.price_from }} chain={chain} />
        <UnitChips value={unit} onPick={pick} />
        <PriceField unit={unit} value={price} onChange={(e) => setPrice(e.target.value)} />
        <p className="note">Помни се и за следващия път, и за двамата.{found && ` Без твоя цена е ${showPrice(found.price, storeUnit)}. ${sourceLine(found.price_from)}`}</p>
      </SheetForm>
      {now.isOwn && (
        <button className="press mt-2 h-11 w-full font-extrabold text-pine" onClick={(e) => { const dialog = e.currentTarget.closest('dialog'); void forget(product.key, storeUnit, found).then((ok) => ok && dialog?.close()) }}>
          Върни както е в магазините
        </button>
      )}
    </Sheet>
  )
}
