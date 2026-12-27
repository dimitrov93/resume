import { groupOf, hasUsualPrice, type Chain, type Product } from './catalog.ts'
import { fromAbout, fromStore } from './source.ts'
import { supabase } from './supabase'
import { typicalPrice } from './typical.ts'
import { priceFor, stemsOf, usualProduct, type Unit } from './units.ts'

export type Found = { price: number; price_from: string }
type Row = { chain: Chain; title: string; category: number; price: number }

/** The price of a plain product from these store products, or an approximate one when the stores do not report it. */
export function plainPrice(plain: Product, unit: Unit, rows: Row[], store: Chain | null): Found | null {
  if (hasUsualPrice(plain)) {
    const found = (store && usualProduct(plain.title, unit, rows.filter((r) => r.chain === store))) || usualProduct(plain.title, unit, rows)
    if (found) return { price: found.price, price_from: fromStore(found.product.chain, found.product.title) }
  }
  const about = typicalPrice(plain.title, unit)
  return about && { price: about.price, price_from: fromAbout(about.shop) }
}

/** What a product costs in the chosen store; when it is not sold there, in another one. Null when nobody knows. */
export async function storePrice(key: string, title: string, unit: Unit, store: Chain | null): Promise<Found | null> {
  const prices = supabase.from('store_prices').select('chain, title, category, price')
  if (!key.startsWith('basic:')) {
    const { data } = await prices.eq('key', key).order('price')
    const rows = (data ?? []) as Row[]
    const row = rows.find((r) => r.chain === store) ?? rows[0]
    const price = row ? priceFor(row, unit) : null
    return price === null ? null : { price, price_from: fromStore(row.chain, row.title) }
  }
  const plain: Product = { key, title, chains: [], price: null, category: 0 }
  const group = groupOf(plain)
  if (!group || !hasUsualPrice(plain)) return plainPrice(plain, unit, [], store)
  const { data } = await prices.in('category', group.categories).ilike('title', `%${stemsOf(title)[0]}%`).order('title').limit(1000)
  return plainPrice(plain, unit, (data ?? []) as Row[], store)
}
