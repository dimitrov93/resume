'use client'

import { basicKey, type Product } from './catalog'
import { useStore } from './store'
import type { Aisle, ShoppingItem } from './types'
import { UNITS, type Unit } from './units'

/** An item typed by hand counts as the plain product with that name. */
const find = (items: ShoppingItem[], key: string, listId: string | null) =>
  items.find((s) => (s.product_key ?? basicKey(s.name)) === key && !s.bought_at && s.list_id === listId)

/** How much of each product is on a list. */
export function useCounts(listId: string | null) {
  const { data, add, editSoon, remove } = useStore()
  const rowOf = (key: string) => find(data.shopping, key, listId)

  const setAmount = (product: Product, amount: number, aisle: Aisle, unit: Unit, price: number | null) => {
    const row = rowOf(product.key)
    if (row && amount) editSoon('shopping', row.id, { amount, in_cart: false, ...(row.price === null && UNITS[row.unit].per === UNITS[unit].per ? { price } : {}) })
    else if (row) void remove('shopping', row.id)
    else if (amount) void add('shopping', { name: product.title, aisle, amount, unit, price, product_key: product.key, chains: product.chains.length === 3 ? [] : product.chains, list_id: listId })
  }
  return { rowOf, setAmount }
}
