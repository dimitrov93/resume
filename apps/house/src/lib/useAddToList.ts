'use client'

import { keyOfItem, type Chain } from './catalog'
import { findItem, itemsOnList, storeOf } from './items'
import { useStore } from './store'
import { storePrice } from './storePrice'
import type { Item } from './types'
import { OWN } from './source'
import { UNITS, convert, roundAmount, showAmount } from './units'

/** Puts many products on a list at once. What is already there gets more of it, not a second row. */
export function useAddToList() {
  const { data, add, addMany, editMany } = useStore()

  /** `list`: an id, null for the main list, or the name of a new one. Gives the id of the list, or undefined when it failed. */
  return async (list: { id: string | null } | { name: string; store: Chain | null }, items: (Item & { /** Only from this store, whatever the list is for. */ only?: Chain | null })[], from = ''): Promise<string | null | undefined> => {
    let listId: string | null
    if ('name' in list) {
      const made = await add('shopping_lists', { name: list.name })
      if (!made) return undefined
      listId = made
    } else listId = list.id

    const there = itemsOnList(data, listId)
    const store = 'name' in list ? list.store : storeOf(there)
    const fresh: typeof items = []
    const saved = [true]
    for (const item of items) {
      const old = findItem(there, keyOfItem(item))
      const moved = old && item.only && item.only !== old.store ? { store: item.only, ...(old.price_from === OWN ? null : await storePrice(keyOfItem(old), old.name, old.unit, item.only)) } : {}
      if (!old) fresh.push(item)
      else if (UNITS[old.unit].per === UNITS[item.unit].per) saved.push(await editMany('shopping', [old.id], { amount: roundAmount(old.amount + convert(item.amount, item.unit, old.unit)), in_cart: false, ...moved }))
      // "1 бр" flour and "200 г" flour can't be added up, so the second becomes a note.
      else saved.push(await editMany('shopping', [old.id], { qty: [old.qty, from ? `${showAmount(item.amount, item.unit)} за ${from}` : `още ${showAmount(item.amount, item.unit)}`].filter(Boolean).join(', ').slice(0, 60), in_cart: false, ...moved }))
    }
    const priced = await Promise.all(fresh.map(async (i) => ({
      ...i,
      // Old shopping and recipes keep the price of their day.
      ...(i.price_from !== OWN ? await storePrice(keyOfItem(i), i.name, i.unit, i.only ?? store) : null),
    })))
    if (fresh.length) saved.push(await addMany('shopping', priced.map(({ only, name, qty, aisle, amount, unit, price, price_from, product_key, chains }) => ({ name, qty, aisle, amount, unit, price, price_from: price_from ?? null, product_key, chains, store: only ?? store, list_id: listId }))))
    return saved.every(Boolean) ? listId : undefined
  }
}
