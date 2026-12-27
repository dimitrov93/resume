'use client'

import { useEffect, useRef } from 'react'
import { basicKey, unitOf } from './catalog'
import { useStore } from './store'
import { OWN } from './source'
import { storePrice, type Found } from './storePrice'
import type { Item, ShoppingItem } from './types'
import { UNITS, convert, type Unit } from './units'

export const keyOfItem = (s: Item) => s.product_key ?? basicKey(s.name)
/** The unit a product on a list would have if nobody had changed it. Store keys start with the category number. */
const usualUnit = (key: string, title: string) => unitOf({ title, category: key.startsWith('basic:') ? 0 : Number(key.split(':')[0]) || 0 })

/** The unit and price the household has set by hand for a product, remembered for the next time. */
export function useProductSettings() {
  const store = useStore()
  const { data, add, edit, remove } = store
  const latest = useRef(store)
  useEffect(() => {
    latest.current = store
  }, [store])
  const find = (key: string) => data.product_settings.find((s) => s.product_key === key)

  /** What to use for a product: the household's choice first, then the store data. */
  const settle = (key: string, unit: Unit, price: number | null) => {
    const own = find(key)
    if (!own) return { unit, price, isOwn: false }
    return { unit: own.unit, price: own.price ?? (UNITS[own.unit].per === UNITS[unit].per ? price : null), isOwn: true }
  }

  const remember = async (key: string, unit: Unit, price: number | null) => {
    const own = find(key)
    return own ? edit('product_settings', own.id, { unit, price }) : !!(await add('product_settings', { product_key: key, unit, price }))
  }

  const NONE = { price: null, price_from: null }
  /** Remembers the choice and puts it on every open list that has the product. `found` is the store's price for that unit. */
  const change = async (key: string, unit: Unit, ownPrice: number | null, found: Found | null) => {
    if (!(await remember(key, unit, ownPrice))) return false
    const rows = data.shopping.filter((s) => !s.bought_at && keyOfItem(s) === key)
    const saved = await Promise.all(rows.map((s) => edit('shopping', s.id, { unit, amount: convert(s.amount, s.unit, unit), ...(ownPrice !== null ? { price: ownPrice, price_from: OWN } : (found ?? NONE)) })))
    return saved.every(Boolean)
  }
  const forget = async (key: string, unit: Unit, found: Found | null) => {
    const own = find(key)
    if (own && !(await remove('product_settings', own.id))) return false
    const rows = data.shopping.filter((s) => !s.bought_at && keyOfItem(s) === key)
    const saved = await Promise.all(rows.map((s) => edit('shopping', s.id, { unit, amount: convert(s.amount, s.unit, unit), ...(found ?? NONE) })))
    return saved.every(Boolean)
  }
  /** A quick change of the unit alone. The price stays when it fits the new unit and comes from the stores when they have it. */
  const switchUnit = async (key: string, title: string, to: Unit) => {
    const { data } = latest.current
    const own = data.product_settings.find((s) => s.product_key === key)
    const usual = usualUnit(key, title)
    const fits = (unit: Unit) => UNITS[unit].per === UNITS[to].per
    const ownPrice = own && fits(own.unit) ? own.price : null
    const rows = data.shopping.filter((s) => !s.bought_at && keyOfItem(s) === key)
    void Promise.all(rows.map((s) => edit('shopping', s.id, { unit: to, amount: convert(s.amount, s.unit, to), ...(fits(s.unit) ? {} : ownPrice === null ? NONE : { price: ownPrice, price_from: OWN }) })))

    if (to !== usual || ownPrice !== null) void (own ? edit('product_settings', own.id, { unit: to, price: ownPrice }) : add('product_settings', { product_key: key, unit: to, price: null }))
    else if (own) void remove('product_settings', own.id)
    const lost = rows.filter((s) => !fits(s.unit))
    if (ownPrice !== null || !lost.length) return
    await Promise.all(lost.map(async (s: ShoppingItem) => {
      const found = await storePrice(key, title, to, s.store ?? null)
      if (found) await edit('shopping', s.id, found)
    }))
  }
  /** In a recipe the unit is only for the recipe: "200 г" flour there says nothing about how flour is bought. */
  const switchRecipeUnit = async (item: Item, to: Unit) => {
    const fits = UNITS[item.unit].per === UNITS[to].per
    void edit('recipe_items', item.id, { unit: to, amount: convert(item.amount, item.unit, to), ...(fits ? {} : NONE) })
    const found = fits ? null : await storePrice(keyOfItem(item), item.name, to, null)
    if (found) await edit('recipe_items', item.id, found)
  }
  /** After an item on a list was edited: keep its new unit or price for the next time. */
  const learn = async (item: Item, unit: Unit, price: number | null) => {
    if (unit === item.unit && price === item.price) return true
    const key = keyOfItem(item)
    const same = UNITS[unit].per === UNITS[usualUnit(key, item.name)].per
    // An unchanged price stays the store's, so it keeps following the store.
    return remember(key, unit, price === item.price && same ? (find(key)?.price ?? null) : price)
  }
  return { settle, change, forget, learn, switchUnit, switchRecipeUnit }
}
