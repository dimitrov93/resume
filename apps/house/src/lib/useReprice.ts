'use client'

import { useEffect, useRef } from 'react'
import type { Chain } from './catalog'
import { todayIso } from './dates'
import { OWN } from './source'
import { useStore } from './store'
import { storePrice } from './storePrice'
import type { Item } from './types'
import { keyOfItem } from './useProductSettings'

/** Gives products today's store price. What the household typed itself stays. */
export function useReprice(table: 'shopping' | 'recipe_items') {
  const { data, edit } = useStore()
  return async (items: Item[], store: Chain | null, wanted: () => boolean = () => true) => {
    const own = (i: Item) => i.price_from === OWN || (table === 'shopping' && data.product_settings.some((s) => s.price !== null && s.product_key === keyOfItem(i)))
    await Promise.all(items.filter((i) => !own(i)).map(async (i) => {
      const found = await storePrice(keyOfItem(i), i.name, i.unit, store)
      if (found && wanted() && (found.price !== i.price || found.price_from !== i.price_from)) void edit(table, i.id, found)
    }))
  }
}

/** Once a day, when a list or a recipe is opened: the stores send new prices every night. */
export function useDailyPrices(id: string, ready: boolean, refresh: () => Promise<void>) {
  const run = useRef(refresh)
  useEffect(() => {
    run.current = refresh
  })
  useEffect(() => {
    if (!ready) return
    const key = `prices:${id}`
    try {
      if (localStorage.getItem(key) === todayIso()) return
      localStorage.setItem(key, todayIso())
    } catch {
      return // Private mode: the prices stay as they were saved.
    }
    void run.current()
  }, [id, ready])
}
