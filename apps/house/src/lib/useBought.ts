'use client'

import { useEffect, useState } from 'react'
import { fromReceipts, type Bought, type ReceiptRow } from './bought'
import { fromReceipt } from './source'
import { supabase } from './supabase'

let known: Bought[] = []

/** What is on the household's receipts. The last answer shows at once the next time. */
export function useBought() {
  const [bought, setBought] = useState(known)
  useEffect(() => {
    let gone = false
    void supabase.from('shopping').select('name, product_key, unit, aisle, price, price_from, bought_at').not('bought_at', 'is', null).like('price_from', `${fromReceipt('')}%`).order('bought_at', { ascending: false }).order('created_at').limit(1000).then(({ data }) => {
      if (!data) return
      known = fromReceipts(data as ReceiptRow[])
      if (!gone) setBought(known)
    })
    return () => {
      gone = true
    }
  }, [])
  return bought
}
