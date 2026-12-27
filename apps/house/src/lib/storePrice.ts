import { CHAINS, groupOf, hasUsualPrice, type Chain, type Product } from './catalog.ts'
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

/** All a store data says about one product, to price it from. */
async function rowsOf(key: string, title: string) {
  const prices = supabase.from('store_prices').select('chain, title, category, price')
  if (!key.startsWith('basic:')) return ((await prices.eq('key', key).order('price')).data ?? []) as Row[]
  const plain = plainOf(key, title)
  const group = groupOf(plain)
  if (!group || !hasUsualPrice(plain)) return []
  return ((await prices.in('category', group.categories).ilike('title', `%${stemsOf(title)[0]}%`).order('title').limit(1000)).data ?? []) as Row[]
}
const plainOf = (key: string, title: string): Product => ({ key, title, chains: [], price: null, category: 0 })

function priceIn(key: string, title: string, unit: Unit, rows: Row[], store: Chain | null): Found | null {
  if (key.startsWith('basic:')) return plainPrice(plainOf(key, title), unit, rows, store)
  const row = rows.find((r) => r.chain === store) ?? rows[0]
  const price = row ? priceFor(row, unit) : null
  return price === null ? null : { price, price_from: fromStore(row.chain, row.title) }
}

/** What a product costs in the chosen store; when it is not sold there, in another one. Null when nobody knows. */
export const storePrice = async (key: string, title: string, unit: Unit, store: Chain | null) => priceIn(key, title, unit, await rowsOf(key, title), store)

/** The price in every store that has the product, to compare them. */
export async function pricesByStore(key: string, title: string, unit: Unit) {
  const rows = await rowsOf(key, title)
  return Object.fromEntries((Object.keys(CHAINS) as Chain[]).map((chain) => {
    const own = rows.filter((r) => r.chain === chain)
    const found = own.length ? priceIn(key, title, unit, own, chain) : null
    return [chain, found?.price_from.startsWith(CHAINS[chain]) ? found.price : null]
  })) as Record<Chain, number | null>
}
