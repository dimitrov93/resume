'use client'

import { useState } from 'react'
import { OWN, sourceLine } from '@/lib/source'
import { allLists, itemsOnList, storeOf } from '@/lib/items'
import { useStore } from '@/lib/store'
import { cap, optionsOf } from '@/lib/text'
import { AISLES, type Aisle, type RecipeItem, type ShoppingItem } from '@/lib/types'
import { UNITS, convert, readNumber, showNumber, type Unit } from '@/lib/units'
import { useProductSettings } from '@/lib/useProductSettings'
import { useReprice } from '@/lib/useReprice'
import { Chips, Field, Sheet, SheetForm } from '@/components/ui'
import { PriceTrend } from '@/components/shopping/PriceHistory'
import { PriceField, UnitChips } from '@/components/shopping/UnitPrice'

/** Everything about one product on a list or in a recipe. */
export function ItemSheet({ item, onClose }: { item: ShoppingItem | RecipeItem; onClose: () => void }) {
  const table = 'recipe_id' in item ? 'recipe_items' : 'shopping'
  const { data, edit, remove, say } = useStore()
  const { learn } = useProductSettings()
  const reprice = useReprice()
  const [name, setName] = useState(item.name)
  const [qty, setQty] = useState(item.qty)
  const [amount, setAmount] = useState(showNumber(item.amount))
  const [unit, setUnit] = useState<Unit>(item.unit)
  const [price, setPrice] = useState(item.price === null ? '' : showNumber(item.price))
  const [aisle, setAisle] = useState<Aisle>(item.aisle)
  const [list, setList] = useState<string | null>('list_id' in item ? item.list_id : null)
  const unchanged = (cost: number | null) => cost === item.price && UNITS[unit].per === UNITS[item.unit].per
  const save = async () => {
    const clean = name.trim()
    if (!clean) {
      say('Напиши какво да се купи.')
      return false
    }
    const much = readNumber(amount)
    const cost = price.trim() ? readNumber(price) : null
    if (much === null || (price.trim() && cost === null)) {
      say(much === null ? 'Провери количеството.' : 'Провери цената.')
      return false
    }
    const inRecipe = table === 'recipe_items'
    const moved = 'list_id' in item && item.list_id !== list
    const store = moved ? storeOf(itemsOnList(data, list)) : 'store' in item ? (item.store ?? null) : null
    if (!inRecipe && !(await learn(item, unit, cost))) return false
    const saved = await edit(table, item.id, { amount: much, unit, price: cost, price_from: cost === null ? null : unchanged(cost) ? (item.price_from ?? null) : OWN, name: cap(clean), qty: qty.trim(), aisle, ...(inRecipe ? {} : { list_id: list, store }) })
    // The other list may be for another store.
    if (saved && moved && 'store' in item && store !== (item.store ?? null)) void reprice([{ ...item, name: cap(clean), unit, price: cost, price_from: unchanged(cost) ? (item.price_from ?? null) : OWN }], store)
    return saved
  }
  const pickUnit = (next: Unit) => {
    setAmount(showNumber(convert(readNumber(amount) ?? UNITS[unit].first, unit, next)))
    // The price is for a piece, a kilogram or a litre, so it can't move from one to another.
    if (UNITS[next].per !== UNITS[unit].per) setPrice(item.price !== null && UNITS[next].per === UNITS[item.unit].per ? showNumber(item.price) : '')
    setUnit(next)
  }
  return (
    <Sheet title="Продукт" onClose={onClose}>
      <SheetForm save={save} remove={() => remove(table, item.id)}>
        <Field label="Продукт" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Количество" inputMode="decimal" maxLength={9} value={amount} onChange={(e) => setAmount(e.target.value)} />
        <UnitChips value={unit} onPick={pickUnit} />
        <PriceField unit={unit} value={price} onChange={(e) => setPrice(e.target.value)} />
        {item.price !== null && unchanged(readNumber(price)) && item.price_from && <p className="note -mt-1">{sourceLine(item.price_from)}</p>}
        <PriceTrend of={{ key: item.product_key, from: item.price_from }} />
        <Field label="Бележка" placeholder="например по-зрели" maxLength={60} value={qty} onChange={(e) => setQty(e.target.value)} />
        <Chips label="Къде в магазина" options={optionsOf(AISLES)} value={aisle} onPick={setAisle} />
        {table === 'shopping' && data.shopping_lists.length > 0 && (
          <Chips label="Списък" options={allLists(data).map((l) => ({ value: l.id, label: l.name }))} value={list} onPick={setList} />
        )}
      </SheetForm>
    </Sheet>
  )
}
