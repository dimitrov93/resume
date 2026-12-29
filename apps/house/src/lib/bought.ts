import { CHAINS, CHAIN_IDS, basicProduct, keyOfItem, type Chain, type Product } from './catalog.ts'
import { todayIso } from './dates.ts'
import { fromReceipt } from './source.ts'
import type { Aisle, ShoppingItem } from './types'
import type { Unit } from './units.ts'

/** The shelf with what is on the household's own receipts. The official data has only a part of what a store sells. */
export const RECEIPTS = 'receipts'

/** How people and receipts write the name of a store, when it is not just as in `CHAINS`. */
const SPELLED: Partial<Record<Chain, RegExp>> = {
  kaufland: /кауфланд/i,
  lidl: /лидл/i,
  billa: /билл?а(?![а-я])/i,
  bogat: /богат.{0,3}беден|bogat.{0,3}beden|^бб(?![а-я])/i,
  lilly: /^лили(?![а-я])/i,
  dm: /^дм(?![а-я])/i,
  pharmacy: /аптек/i,
}
/** The store on a receipt, or null for a shop that is not in the catalog. */
export const chainOf = (shop: string): Chain | null =>
  CHAIN_IDS.find((c) => new RegExp(`(?<![a-zа-я])${CHAINS[c]}(?![a-zа-я])`, 'i').test(shop) || SPELLED[c]?.test(shop.trim())) ?? null

const LABEL = fromReceipt('')
export type ReceiptRow = Pick<ShoppingItem, 'name' | 'product_key' | 'unit' | 'aisle' | 'price' | 'price_from' | 'bought_at'>
/** `price` is what was paid the last time for 1 piece, 1 kg or 1 l. */
export type Bought = { product: Product; shop: string; chain: Chain | null; unit: Unit; aisle: Aisle; price: number; price_from: string; day: string }

/** Every product of every shop once, with its newest price. `rows` start with the newest. */
export function fromReceipts(rows: ReceiptRow[]): Bought[] {
  const found = new Map<string, Bought>()
  for (const r of rows) {
    const shop = r.price_from?.startsWith(LABEL) ? r.price_from.slice(LABEL.length + 1).trim() : ''
    if (!shop || r.price === null || !r.bought_at) continue
    const chain = chainOf(shop)
    const key = keyOfItem(r)
    const id = `${chain ?? shop.toLowerCase()} ${key}`
    if (!found.has(id)) found.set(id, { product: basicProduct(r.name, key), shop: chain ? CHAINS[chain] : shop, chain, unit: r.unit, aisle: r.aisle, price: r.price, price_from: r.price_from!, day: todayIso(new Date(r.bought_at)) })
  }
  return [...found.values()]
}

/** What was bought in one store, or anywhere; with `words`, only what has all of them. A product from two shops shows once, with the newest price. */
export function boughtIn(all: Bought[], chain: Chain | null, words: string[] = []) {
  const seen = new Set<string>()
  return all.filter((b) => {
    const fits = (!chain || b.chain === chain) && words.every((w) => b.product.title.toLowerCase().includes(w)) && !seen.has(b.product.key)
    if (fits) seen.add(b.product.key)
    return fits
  })
}
