'use client'

import { basicKey, type Product } from './catalog'
import { useStore } from './store'
import type { Aisle, Item } from './types'
import { EGGS, UNITS, more, type Unit } from './units'
import { useProductSettings } from './useProductSettings'

/** Where products are added: a shopping list (null = the main one) or a recipe. */
export type Target = { list: string | null } | { recipe: string }

/** An item typed by hand counts as the plain product with that name. */
export const findItem = <T extends Item>(items: T[], key: string) => items.find((s) => (s.product_key ?? basicKey(s.name)) === key)

/** How much of each product is on a list or in a recipe. */
export function useCounts(target: Target) {
  const { data, add, editSoon, remove } = useStore()
  const { switchUnit, switchRecipeUnit } = useProductSettings()
  const inRecipe = 'recipe' in target
  const table = inRecipe ? 'recipe_items' : 'shopping'
  const items: Item[] = inRecipe ? data.recipe_items.filter((i) => i.recipe_id === target.recipe) : data.shopping.filter((s) => !s.bought_at && s.list_id === target.list)
  const rowOf = (key: string) => findItem(items, key)

  const setAmount = (product: Product, amount: number, aisle: Aisle, unit: Unit, price: number | null) => {
    const row = rowOf(product.key)
    if (row && amount) return editSoon(table, row.id, { amount, ...(inRecipe ? {} : { in_cart: false }), ...(row.price === null && UNITS[row.unit].per === UNITS[unit].per ? { price } : {}) })
    if (row) return void remove(table, row.id)
    if (!amount) return
    // Recipes are measured in grams, not in half kilograms. Eggs are bought in tens and cooked one by one.
    const own = inRecipe ? { recipe_id: target.recipe, ...(unit === 'kg' ? { unit: 'g', amount: more(0, 'g') } : { unit, amount }) } : { list_id: target.list, unit, amount: unit === 'pc' && EGGS.test(product.title) ? 10 : amount }
    void add(table, { name: product.title, aisle, price, product_key: product.key, chains: product.chains.length === 3 ? [] : product.chains, ...own })
  }
  const setUnit = (product: Product, unit: Unit) => {
    const row = rowOf(product.key)
    if (row) void (inRecipe ? switchRecipeUnit(row, unit) : switchUnit(product.key, product.title, unit))
  }
  return { rowOf, setAmount, setUnit }
}
