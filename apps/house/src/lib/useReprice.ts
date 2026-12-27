'use client'

import type { Chain } from './catalog'
import { OWN } from './source'
import { useStore } from './store'
import { storePrice } from './storePrice'
import type { Item } from './types'
import { keyOfItem } from './useProductSettings'

/** Gives products on a list the price of a store. What the household typed itself stays. */
export function useReprice() {
  const { data, edit } = useStore()
  return async (items: Item[], store: Chain | null, wanted: () => boolean = () => true) => {
    const own = (i: Item) => i.price_from === OWN || data.product_settings.some((s) => s.price !== null && s.product_key === keyOfItem(i))
    await Promise.all(items.filter((i) => !own(i)).map(async (i) => {
      const found = await storePrice(keyOfItem(i), i.name, i.unit, store)
      if (found && wanted() && (found.price !== i.price || found.price_from !== i.price_from)) void edit('shopping', i.id, found)
    }))
  }
}
