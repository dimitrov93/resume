'use client'

import { useRef, useState } from 'react'
import type { Chain } from './catalog'
import { storeOf } from './items'
import { useStore } from './store'
import type { ShoppingItem } from './types'
import { useReprice } from './useReprice'

/** The store a list will be bought in (null = anywhere). Choosing one gives every product that store's price. */
export function useListStore(listId: string | null, items: ShoppingItem[]) {
  const { editMany } = useStore()
  // The products carry the store; an empty list has only this.
  const [chosen, setChosen] = useState<Record<string, Chain | null>>({})
  const reprice = useReprice()
  const turn = useRef(0)
  const id = listId ?? ''
  const store = items.length ? storeOf(items) : (chosen[id] ?? null)

  const pick = async (next: Chain | null) => {
    setChosen((old) => ({ ...old, [id]: next }))
    if (!items.length || next === store) return
    const n = ++turn.current
    void editMany('shopping', items.map((i) => i.id), { store: next })
    await reprice(items, next, () => n === turn.current)
  }
  return { store, pick }
}
