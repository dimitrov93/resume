'use client'

import { useEffect, useState } from 'react'
import { fromReceipts, type Bought, type ReceiptRow } from './bought'
import { openHome, perHome } from './home'
import { fromReceipt } from './source'
import { supabase } from './supabase'

const known = perHome<Bought[]>([])

/** What is on the household's receipts. The last answer shows at once the next time. */
export function useBought() {
  const [bought, setBought] = useState(known.get)
  useEffect(() => {
    let gone = false
    const home = openHome()
    void supabase.from('shopping').select('name, product_key, unit, aisle, price, price_from, bought_at').not('bought_at', 'is', null).like('price_from', `${fromReceipt('')}%`).order('bought_at', { ascending: false }).order('created_at').limit(1000).then(({ data }) => {
      if (!data) return
      const rows = fromReceipts(data as ReceiptRow[])
      known.keep(home, rows)
      if (!gone) setBought(rows)
    })
    return () => {
      gone = true
    }
  }, [])
  return bought
}
