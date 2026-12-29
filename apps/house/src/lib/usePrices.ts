'use client'

import { useEffect, useState } from 'react'
import { isBasic, type Chain } from './catalog'
import { sellerOf, type HistoryOf, type PriceDay, type PriceMove, type PricePoint } from './history'
import { supabase } from './supabase'
import { unitOfTitle, type Unit } from './units'

export type History = { title: string; unit: Unit; /** The store its price is from now. */ chain: Chain | null; points: PricePoint[] }

/** The prices of a product by day, in every store that has it; null while loading and when there are none. */
export function useHistory({ key, from }: HistoryOf): History | null {
  const id = `${key} ${from}`
  const [result, setResult] = useState<{ for: string; history: History | null } | null>(null)
  useEffect(() => {
    let stale = false
    void (async () => {
      const seller = sellerOf(from)
      const known = supabase.from('store_prices').select('key, title, category').limit(1)
      const plain = !key || isBasic(key)
      if (plain && !seller) return
      const { data } = await (plain ? known.eq('chain', seller!.chain).eq('title', seller!.title) : known.eq('key', key))
      const product = data?.[0]
      if (!product || stale) return
      const { data: points } = await supabase.from('price_history').select('chain, day, price, promo').eq('key', product.key).order('day').limit(1000)
      if (stale || !points?.length) return
      setResult({ for: id, history: { title: seller?.title ?? product.title, unit: unitOfTitle(product.title, product.category), chain: seller?.chain ?? null, points: points as PricePoint[] } })
    })()
    return () => { stale = true }
  }, [id, key, from])
  return result?.for === id ? result.history : null
}

/** How many prices changed on every day, the newest last. Null while loading. */
export function usePriceDays() {
  const [days, setDays] = useState<PriceDay[] | null>(null)
  useEffect(() => {
    void supabase.from('price_days').select('day, down, up').order('day', { ascending: false }).limit(90).then(({ data }) => setDays(((data ?? []) as PriceDay[]).reverse()))
  }, [])
  return days
}

/** What became cheaper or dearer on a day, the biggest differences first. Null while loading. */
export function useMoves(day: string | null, down: boolean, chain: Chain | null) {
  const id = [day, down, chain].join('|')
  const [result, setResult] = useState<{ for: string; moves: PriceMove[]; failed: boolean } | null>(null)
  useEffect(() => {
    if (!day) return
    let stale = false
    let query = supabase.from('price_changes').select('chain, key, title, category, price, old, promo, diff').eq('day', day)
    query = down ? query.lt('diff', 0) : query.gt('diff', 0)
    if (chain) query = query.eq('chain', chain)
    void query.order('size', { ascending: false }).order('title').limit(1000).then(({ data, error }) => {
      if (!stale) setResult({ for: id, moves: (data ?? []) as PriceMove[], failed: !!error })
    })
    return () => { stale = true }
  }, [id, day, down, chain])
  return result?.for === id ? result : null
}
