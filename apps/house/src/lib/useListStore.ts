'use client'

import { useRef, useState } from 'react'
import type { Chain } from './catalog'
import { OWN } from './source'
import { useStore } from './store'
import { storePrice } from './storePrice'
import type { ShoppingItem } from './types'
import { keyOfItem } from './useProductSettings'

/** The store a list will be bought in (null = anywhere). Choosing one gives every product that store's price. */
export function useListStore(listId: string | null, items: ShoppingItem[]) {
  const { edit, editMany } = useStore()
  // The products carry the store; an empty list has only this.
  const [chosen, setChosen] = useState<Record<string, Chain | null>>({})
  const turn = useRef(0)
  const id = listId ?? ''
  const store = items.length ? (items[0].store ?? null) : (chosen[id] ?? null)

  const pick = async (next: Chain | null) => {
    setChosen((old) => ({ ...old, [id]: next }))
    if (!items.length || next === store) return
    const n = ++turn.current
    void editMany('shopping', items.map((i) => i.id), { store: next })
    await Promise.all(items.filter((i) => i.price_from !== OWN).map(async (i) => {
      const found = await storePrice(keyOfItem(i), i.name, i.unit, next)
      if (found && n === turn.current) void edit('shopping', i.id, found)
    }))
  }
  return { store, pick }
}
