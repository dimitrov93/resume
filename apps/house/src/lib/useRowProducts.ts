'use client'

import { isEverywhere } from './catalog'
import { useStore } from './store'
import { hasProduct, inPazar, productRow, textRow, wishFrom, type DraftRow, type RowProduct } from './taskRows'
import type { Wish } from './wish'
import { useWishes, type Pick } from './useWishes'

const fromPick = (p: Pick): RowProduct => ({ name: p.product.title, qty: '', aisle: p.aisle, amount: p.amount, unit: p.unit, price: p.price, price_from: p.price_from, product_key: p.product.key, chains: isEverywhere(p.product.chains) ? [] : p.product.chains, store: p.store })

/** Finds the products behind what was written in a list. */
export function useRowProducts() {
  const { data } = useStore()
  const { find } = useWishes()
  /** The product, or null when the stores have nothing like it. */
  const look = async (wish: Wish): Promise<RowProduct | null> => {
    const pick = await find(wish)
    return pick.known ? fromPick(pick) : null
  }
  const rowOf = (product: RowProduct) => productRow(product, inPazar(data, product))
  /** Only what was said to be from a store becomes a product by itself; the rest stays as it was written. */
  const rowsFrom = async (things: string[]) => {
    const rows: DraftRow[] = []
    const found = await Promise.all(things.map((t) => (wishFrom(t).store ? look(wishFrom(t)) : null)))
    things.forEach((t, i) => {
      const product = found[i]
      if (!product) rows.push(textRow(t))
      else if (!hasProduct(rows, product)) rows.push(rowOf(product))
    })
    return rows
  }
  return { look, rowOf, rowsFrom }
}
