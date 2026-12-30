'use client'

import { useEffect, useState } from 'react'
import { openHome, perHome } from './home'
import { mostBought, type Bought, type Quick } from './often'
import { supabase } from './supabase'

const known = perHome<Quick[] | null>(null)

/** Null while it loads. The last answer shows at once the next time. */
export function useOften() {
  const [often, setOften] = useState(known.get)
  useEffect(() => {
    let gone = false
    const home = openHome()
    void supabase.from('shopping').select('name, product_key, aisle, chains, trip_id').not('bought_at', 'is', null).order('bought_at', { ascending: false }).limit(500).then(({ data }) => {
      const often = mostBought((data ?? []) as Bought[])
      known.keep(home, often)
      if (!gone) setOften((old) => old ?? often)
    })
    return () => {
      gone = true
    }
  }, [])
  return often
}
