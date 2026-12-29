'use client'

import { useEffect, useState } from 'react'
import { RECEIPTS } from './bought'
import { GROUPS, OFFERS, PRODUCT_FIELDS, latin, rank, type Chain, type Product } from './catalog'
import { supabase } from './supabase'

/** Supabase gives no more rows than this for one question. */
export const MAX_ROWS = 1000
/** How many keys fit in the address of one request. */
const KEYS = 60
/** The last answers, shown at once while the new ones load. */
const known = new Map<string, Result>()
type Result = { for: string; items: Product[]; failed: boolean }

/** The products with the prices of one store. One that more stores sell comes with the lowest price of all of them. */
export async function inStore(items: Product[], chain: Chain): Promise<Product[]> {
  const shared = items.filter((p) => p.chains.length > 1).map((p) => p.key)
  const parts = Array.from({ length: Math.ceil(shared.length / KEYS) }, (_, i) => shared.slice(i * KEYS, (i + 1) * KEYS))
  const found = await Promise.all(parts.map((keys) => supabase.from('store_prices').select('key, price').eq('chain', chain).in('key', keys).order('price', { ascending: false })))
  const prices = new Map(found.flatMap((f) => f.data ?? []).map((r) => [r.key as string, r.price as number]))
  return items.map((p) => {
    if (p.chains.length < 2) return p
    const card = p.card_chain === chain ? {} : { card_price: null, card_chain: null }
    return p.offer_chain === chain ? { ...p, ...card } : { ...p, ...card, price: prices.get(p.key) ?? p.price, offer: null, offer_chain: null, offer_until: null }
  })
}

/** Products of one group, or of all groups when there are words to search for. */
export function useProducts(groupId: string, chain: Chain | null, search: string): Result | null {
  const id = [search ? '' : groupId, chain ?? '', search].join('|')
  const [result, setResult] = useState<Result | null>(null)
  const nothing = groupId === RECEIPTS && !search
  useEffect(() => {
    if (nothing) return
    let stale = false
    const timer = setTimeout(async () => {
      let query = supabase.from('products').select(PRODUCT_FIELDS)
      // The key is in Latin letters, so "милка" also finds "Milka".
      if (search) for (const w of search.split(' ')) query = query.or(`title.ilike.%${w}%,key.ilike.%${latin(w)}%`)
      else if (groupId === OFFERS) query = query.not('offer', 'is', null)
      else query = query.in('category', GROUPS.find((g) => g.id === groupId)!.categories)
      if (chain) query = groupId === OFFERS && !search ? query.eq('offer_chain', chain) : query.contains('chains', [chain])
      const { data, error } = await (groupId === OFFERS && !search ? query.order('category') : query).order('title').limit(MAX_ROWS)
      if (stale) return
      let items = (data ?? []) as Product[]
      if (chain) {
        items = await inStore(items, chain)
        if (stale) return
      }
      const next = { for: id, items: search ? rank(items, search.split(' ')) : items, failed: !!error }
      if (!error && !search) known.set(id, next)
      setResult(next)
    }, search ? 250 : 0)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [id, groupId, chain, search, nothing])
  return result?.for === id && !(result.failed && known.has(id)) ? result : (known.get(id) ?? null)
}
