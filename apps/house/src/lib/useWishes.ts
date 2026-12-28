'use client'

import { PRODUCT_FIELDS, aisleOf, unitOf, type Chain, type Product } from './catalog'
import { OWN } from './source'
import { storePrice } from './storePrice'
import { supabase } from './supabase'
import type { Aisle } from './types'
import { UNITS, type Unit } from './units'
import { useProductSettings } from './useProductSettings'
import { inStore } from './useProducts'
import { amountFor, filterFor, joinSame, plainProduct, prefersReal, rankFound, saidProduct, stemsFor, type Wish } from './wish'

/** How many other products are offered for one that was asked for. */
const OTHERS = 12
const FOUND = 300

/** A wish with the product that was found for it. */
export type Pick = {
  id: string
  wish: Wish
  product: Product
  /** What else it could be, the chosen one too. */
  options: Product[]
  /** False when the stores have nothing like it and it stays as it was said. */
  known: boolean
  amount: number
  unit: Unit
  aisle: Aisle
  store: Chain | null
  price: number | null
  price_from: string | null
}

async function search(words: string[][], store: Chain | null): Promise<Product[]> {
  if (!words.length) return []
  let query = supabase.from('products').select(PRODUCT_FIELDS)
  for (const spellings of words) query = query.or(filterFor(spellings))
  if (store) query = query.contains('chains', [store])
  const { data } = await query.order('title').limit(FOUND)
  const items = (data ?? []) as Product[]
  return store ? inStore(items, store) : items
}

/** The products for a wish, the best first; `known` tells whether the first one is really it. */
async function optionsFor(wish: Wish): Promise<{ options: Product[]; known: boolean }> {
  const words = stemsFor(wish)
  const plain = plainProduct(wish)
  const found = rankFound(wish, await search(words, wish.store)).slice(0, OTHERS)
  if (plain) return { options: prefersReal(wish, found) ? [...found, plain] : [plain, ...found], known: true }
  const said = saidProduct(wish)
  if (found.length) return { options: [...found, said], known: true }
  // Close things are only offered: the same in another store, or what has at least the main word.
  const elsewhere = wish.store ? rankFound(wish, await search(words, null)) : []
  const close = elsewhere.length || words.length < 2 ? elsewhere : rankFound({ ...wish, words: wish.words.slice(0, 1) }, await search(words.slice(0, 1), wish.store))
  return { options: [said, ...close.slice(0, OTHERS)], known: false }
}

/** Finds the products that were asked for, with their prices. */
export function useWishes() {
  const { settle } = useProductSettings()

  const priced = async <T extends { product: Product; unit: Unit; store: Chain | null }>(pick: T) => {
    const { key, title } = pick.product
    const found = await storePrice(key, title, pick.unit, pick.store)
    const own = settle(key, pick.unit, null)
    // The household's own price counts when it is for the same: a piece, a kilogram or a litre.
    if (own.price !== null && UNITS[own.unit].per === UNITS[pick.unit].per) return { ...pick, price: own.price, price_from: OWN }
    return { ...pick, price: found?.price ?? null, price_from: found?.price_from ?? null }
  }
  /** Puts a product in the place of the wish. */
  const choose = (pick: Omit<Pick, 'amount' | 'unit' | 'aisle' | 'price' | 'price_from'>, product: Product): Promise<Pick> => {
    const usual = settle(product.key, unitOf(product), null).unit
    const aisle = aisleOf(product)
    // From another store than the one that was said: then it is for that one.
    const store = pick.store && product.chains.length && !product.chains.includes(pick.store) ? product.chains[0] : pick.store
    return priced({ ...pick, product, store, aisle: aisle === 'other' ? pick.wish.aisle : aisle, ...amountFor(pick.wish, product, usual) })
  }
  const find = async (wish: Wish, id: string = crypto.randomUUID()): Promise<Pick> => {
    const { options, known } = await optionsFor(wish)
    return choose({ id, wish, options, known, store: wish.store, product: options[0] }, options[0])
  }
  const findAll = async (wishes: Wish[]) => joinSame(await Promise.all(wishes.map((w) => find(w))))
  return { findAll, find, choose, priced }
}
