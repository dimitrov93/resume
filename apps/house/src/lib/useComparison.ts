'use client'

import { useEffect, useState } from 'react'
import { keyOfItem } from './catalog'
import { compareStores, type Offered } from './compare'
import { pricesByStore } from './storePrice'
import type { ShoppingItem } from './types'

/** What a list costs in every store. It is asked once, for the list as it was when the page or menu was opened. */
export function useComparison(items: ShoppingItem[]) {
  const [offered, setOffered] = useState<Offered[] | null>(null)
  const [asked] = useState(items)
  useEffect(() => {
    let gone = false
    void Promise.all(asked.map(async (i) => ({ name: i.name, amount: i.amount, unit: i.unit, prices: await pricesByStore(keyOfItem(i), i.name, i.unit) }))).then((all) => { if (!gone) setOffered(all) })
    return () => {
      gone = true
    }
  }, [asked])
  const result = offered && compareStores(offered)
  const cheapest = result && result.shared > 0 && result.stores[1].total !== null && result.stores[0].total! < result.stores[1].total ? result.stores[0].chain : null
  return { asked, offered, result, cheapest }
}
