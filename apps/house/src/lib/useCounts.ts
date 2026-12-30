'use client'

import { isEverywhere, type Chain, type Product } from './catalog'
import { findItem, itemsOfRecipe, itemsOnList } from './items'
import { inPazar, productRow, type DraftRow, type RowProduct } from './taskRows'
import { useStore } from './store'
import { storePrice, type Found } from './storePrice'
import type { Aisle, Item } from './types'
import { EGGS, UNITS, convert, more, type Unit } from './units'
import { useProductSettings } from './useProductSettings'

/** Where products are added: a shopping list (null = the main one), a recipe, or the rows of a task that is being written. `store`: whose products and prices to use, null = of all stores. */
export type Target = { list: string | null; store: Chain | null } | { recipe: string; store: Chain | null } | { rows: DraftRow[]; onRows: (change: (rows: DraftRow[]) => DraftRow[]) => void; store: Chain | null }

/** How much of each product is on a list or in a recipe. */
export function useCounts(target: Target) {
  const { data, add, edit, editSoon, remove } = useStore()
  const { switchUnit, switchRecipeUnit } = useProductSettings()
  const inTask = 'rows' in target
  const inRecipe = 'recipe' in target
  const table = inRecipe ? 'recipe_items' : 'shopping'
  const items: Item[] = inTask ? target.rows.flatMap((r) => (r.product ? [{ ...r.product, id: r.id }] : [])) : inRecipe ? itemsOfRecipe(data, target.recipe) : itemsOnList(data, target.list)
  const rowOf = (key: string) => findItem(items, key)

  const setAmount = (product: Product, amount: number, aisle: Aisle, unit: Unit, found: Found | null) => {
    const row = rowOf(product.key)
    if (inTask) {
      const patch = (id: string, change: Partial<RowProduct>) => target.onRows((rows) => rows.map((r) => (r.id === id && r.product ? { ...r, product: { ...r.product, ...change } } : r)))
      if (row) return amount ? patch(row.id, { amount }) : target.onRows((rows) => rows.filter((r) => r.id !== row.id))
      if (!amount) return
      const fresh: RowProduct = { name: product.title, qty: '', aisle, unit, amount: unit === 'pc' && EGGS.test(product.title) ? 10 : amount, price: found?.price ?? null, price_from: found?.price_from ?? null, product_key: product.key, chains: isEverywhere(product.chains) ? [] : product.chains, store: target.store }
      const there = inPazar(data, fresh)
      const made = productRow(fresh, there)
      target.onRows((rows) => [...rows, made])
      if (!found && !there) void storePrice(product.key, product.title, unit, target.store).then((late) => late && patch(made.id, late))
      return
    }
    if (row && amount) return editSoon(table, row.id, { amount, ...(inRecipe ? {} : { in_cart: false }), ...(row.price === null && UNITS[row.unit].per === UNITS[unit].per ? found : {}) })
    if (row) return void remove(table, row.id)
    if (!amount) return
    // Recipes are measured in grams, not in half kilograms. Eggs are bought in tens and cooked one by one.
    const own = inRecipe ? { recipe_id: target.recipe, ...(unit === 'kg' ? { unit: 'g', amount: more(0, 'g') } : { unit, amount }) } : { list_id: target.list, store: target.store, unit, amount: unit === 'pc' && EGGS.test(product.title) ? 10 : amount }
    const id = crypto.randomUUID()
    const added = add(table, { id, name: product.title, aisle, price: found?.price ?? null, price_from: found?.price_from ?? null, product_key: product.key, chains: isEverywhere(product.chains) ? [] : product.chains, ...own })
    // The page shows only the chosen store; another one may have a price.
    if (!found) void Promise.all([storePrice(product.key, product.title, unit, target.store), added]).then(([late, ok]) => { if (late && ok) void edit(table, id, late) })
  }
  const setUnit = (product: Product, unit: Unit) => {
    const row = rowOf(product.key)
    if (row && inTask) {
      const fits = UNITS[row.unit].per === UNITS[unit].per
      const patch = (change: Partial<RowProduct>) => target.onRows((rows) => rows.map((r) => (r.id === row.id && r.product ? { ...r, product: { ...r.product, ...change } } : r)))
      patch({ unit, amount: convert(row.amount, row.unit, unit), ...(fits ? {} : { price: null, price_from: null }) })
      if (!fits) void storePrice(product.key, product.title, unit, target.store).then((late) => late && patch(late))
    } else if (row) void (inRecipe ? switchRecipeUnit(row, unit) : switchUnit(product.key, product.title, unit))
  }
  return { rowOf, setAmount, setUnit }
}
