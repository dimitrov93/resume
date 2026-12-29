'use client'

import { MAIN_LIST, itemsOnList } from './items'
import { useStore } from './store'

/** Deletes a list with its products, with a way back. The main list always stays, so it is only emptied. */
export function useDropList() {
  const { data, add, addMany, remove, removeMany, say } = useStore()
  return (id: string | null) => {
    const items = itemsOnList(data, id)
    const list = data.shopping_lists.find((l) => l.id === id)
    if (!list) {
      void removeMany('shopping', items.map((s) => s.id))
      return say(`„${MAIN_LIST}“ е празен.`, () => void addMany('shopping', items))
    }
    // The database deletes its products along with it.
    void remove('shopping_lists', list.id)
    say(`Изтрит списък: ${list.name}`, async () => {
      if ((await add('shopping_lists', list)) && items.length) void addMany('shopping', items)
    })
  }
}
