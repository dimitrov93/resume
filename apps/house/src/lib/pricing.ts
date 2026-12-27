import { CHAINS, groupOf, hasUsualPrice, type Chain, type Product } from './catalog.ts'
import { fromAbout, fromStore } from './source.ts'
import type { SupabaseClient } from '@supabase/supabase-js'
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

/** What the stores say about one product. Null when they could not be asked, which is not the same as nothing. */
async function rowsOf(db: SupabaseClient, key: string, title: string): Promise<Row[] | null> {
  const prices = db.from('store_prices').select('chain, title, category, price')
  if (!key.startsWith('basic:')) return (await prices.eq('key', key).order('price')).data as Row[] | null
  const plain = plainOf(key, title)
  const group = groupOf(plain)
  if (!group || !hasUsualPrice(plain)) return []
  return (await prices.in('category', group.categories).ilike('title', `%${stemsOf(title)[0]}%`).order('title').limit(1000)).data as Row[] | null
}
const plainOf = (key: string, title: string): Product => ({ key, title, chains: [], price: null, category: 0 })

function priceIn(key: string, title: string, unit: Unit, rows: Row[], store: Chain | null): Found | null {
  if (key.startsWith('basic:')) return plainPrice(plainOf(key, title), unit, rows, store)
  const row = rows.find((r) => r.chain === store) ?? rows[0]
  const price = row ? priceFor(row, unit) : null
  return price === null ? null : { price, price_from: fromStore(row.chain, row.title) }
}

/** What a product costs in the chosen store; when it is not sold there, in another one. Null when nobody knows. */
export async function findPrice(db: SupabaseClient, key: string, title: string, unit: Unit, store: Chain | null) {
  const rows = await rowsOf(db, key, title)
  return rows && priceIn(key, title, unit, rows, store)
}

/** The price in every store that has the product, to compare them. */
export async function findByStore(db: SupabaseClient, key: string, title: string, unit: Unit) {
  const rows = (await rowsOf(db, key, title)) ?? []
  return Object.fromEntries((Object.keys(CHAINS) as Chain[]).map((chain) => {
    const own = rows.filter((r) => r.chain === chain)
    const found = own.length ? priceIn(key, title, unit, own, chain) : null
    return [chain, found?.price_from.startsWith(CHAINS[chain]) ? found.price : null]
  })) as Record<Chain, number | null>
}
