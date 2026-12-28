'use client'

import { useStore } from './store'
import type { Item } from './types'

/** Changes how much of a product there is on a list or in a recipe; zero takes it out, with a way back. */
export function useSetAmount(table: 'shopping' | 'recipe_items') {
  const { add, editSoon, remove, say } = useStore()
  return (item: Item, amount: number) => {
    if (amount) return editSoon(table, item.id, { amount })
    const row: Partial<Item> = { ...item }
    delete row.id
    void remove(table, item.id)
    say(`Махнато: ${item.name}`, () => void add(table, row))
  }
}
