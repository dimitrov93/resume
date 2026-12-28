'use client'

import { isEverywhere } from './catalog'
import { useAddToList } from './useAddToList'
import type { Pick } from './useWishes'

/** Puts what the AI found on a list, or on a new one with this name. Gives the id of the list, or undefined when it failed. */
export function useAddPicks() {
  const addToList = useAddToList()
  return (list: { id: string | null } | { name: string }, picks: Pick[]) =>
    addToList(
      'name' in list ? { name: list.name, store: null } : list,
      picks.map((p) => ({ id: p.id, name: p.product.title, qty: '', aisle: p.aisle, amount: p.amount, unit: p.unit, price: p.price, price_from: p.price_from, product_key: p.product.key, chains: isEverywhere(p.product.chains) ? [] : p.product.chains, only: p.store })),
    )
}
