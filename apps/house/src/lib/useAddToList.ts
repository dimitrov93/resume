'use client'

import type { Chain } from './catalog'
import { useStore } from './store'
import { storePrice } from './storePrice'
import type { Item } from './types'
import { OWN } from './source'
import { UNITS, convert, showAmount } from './units'
import { findItem } from './useCounts'
import { keyOfItem } from './useProductSettings'

/** Puts many products on a list at once. What is already there gets more of it, not a second row. */
export function useAddToList() {
  const { data, add, addMany, editMany } = useStore()

  /** `list`: an id, null for the main list, or the name of a new one. Gives the id of the list, or undefined when it failed. */
  return async (list: { id: string | null } | { name: string; store: Chain | null }, items: Item[], from: string): Promise<string | null | undefined> => {
    let listId: string | null
    if ('name' in list) {
      const made = await add('shopping_lists', { name: list.name })
      if (!made) return undefined
      listId = made
    } else listId = list.id

    const there = data.shopping.filter((s) => !s.bought_at && s.list_id === listId)
    const store = 'name' in list ? list.store : (there[0]?.store ?? null)
    const fresh: Item[] = []
    const saved = [true]
    for (const item of items) {
      const old = findItem(there, keyOfItem(item))
      if (!old) fresh.push(item)
      else if (UNITS[old.unit].per === UNITS[item.unit].per) saved.push(await editMany('shopping', [old.id], { amount: Math.round((old.amount + convert(item.amount, item.unit, old.unit)) * 1000) / 1000, in_cart: false }))
      // "1 бр" flour and "200 г" flour can't be added up, so the second becomes a note.
      else saved.push(await editMany('shopping', [old.id], { qty: [old.qty, `${showAmount(item.amount, item.unit)} за ${from}`].filter(Boolean).join(', ').slice(0, 60), in_cart: false }))
    }
    const priced = await Promise.all(fresh.map(async (i) => ({
      ...i,
      // Old shopping and recipes keep the price of their day.
      ...(i.price_from !== OWN ? await storePrice(keyOfItem(i), i.name, i.unit, store) : null),
    })))
    if (fresh.length) saved.push(await addMany('shopping', priced.map(({ name, qty, aisle, amount, unit, price, price_from, product_key, chains }) => ({ name, qty, aisle, amount, unit, price, price_from: price_from ?? null, product_key, chains, store, list_id: listId }))))
    return saved.every(Boolean) ? listId : undefined
  }
}
