'use client'

import { useStore } from './store'
import { useTaskRows } from './useTaskRows'
import type { Item } from './types'

/** Changes how much of a product there is on a list or in a recipe; zero takes it out, with a way back. */
export function useSetAmount(table: 'shopping' | 'recipe_items') {
  const { data, add, editSoon, remove, say } = useStore()
  const { relink } = useTaskRows()
  return (item: Item, amount: number) => {
    if (amount) return editSoon(table, item.id, { amount })
    void remove(table, item.id)
    // In the lists of the tasks it stays as a plain row; with the product comes back what they are to each other.
    const rows = data.task_rows.filter((r) => r.shopping_id === item.id).map((r) => r.id)
    say(`Махнато: ${item.name}`, () => {
      void add(table, item)
      if (rows.length) void relink(rows, item.id)
    })
  }
}
