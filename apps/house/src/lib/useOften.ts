'use client'

import { useEffect, useState } from 'react'
import { mostBought, type Bought, type Quick } from './often'
import { supabase } from './supabase'

let known: Quick[] | null = null

/** Null while it loads. The last answer shows at once the next time. */
export function useOften() {
  const [often, setOften] = useState(known)
  useEffect(() => {
    let gone = false
    void supabase.from('shopping').select('name, product_key, aisle, chains, trip_id').not('bought_at', 'is', null).order('bought_at', { ascending: false }).limit(500).then(({ data }) => {
      known = mostBought((data ?? []) as Bought[])
      if (!gone) setOften((old) => old ?? known)
    })
    return () => {
      gone = true
    }
  }, [])
  return often
}
