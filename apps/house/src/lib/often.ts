import { aisleOf, basicProduct, isBasic, keyOfItem, type Product } from './catalog.ts'
import type { Aisle, ShoppingItem } from './types'

export type Quick = { product: Product; aisle: Aisle }
export type Bought = Pick<ShoppingItem, 'name' | 'product_key' | 'aisle' | 'chains' | 'trip_id'>

const SHOWN = 8
/** Until there is enough history. */
const USUAL = ['Хляб', 'Прясно мляко', 'Яйца', 'Банани', 'Домати', 'Сирене', 'Кафе', 'Кисело мляко'].map((name) => basicProduct(name)).map((product) => ({ product, aisle: aisleOf(product) }))

/** What was bought in the most shoppings, at least in two, and then everyday products. */
export function mostBought(rows: Bought[]): Quick[] {
  const seen = new Map<string, { row: Bought; trips: Set<string | null> }>()
  for (const row of rows) {
    const key = keyOfItem(row)
    const known = seen.get(key) ?? { row, trips: new Set() }
    known.trips.add(row.trip_id)
    seen.set(key, known)
  }
  const often = [...seen.entries()].filter(([, s]) => s.trips.size > 1).sort((a, b) => b[1].trips.size - a[1].trips.size)
    // Store keys start with the category number.
    .map(([key, { row }]) => ({ product: { ...basicProduct(row.name, key), chains: row.chains as Product['chains'], category: isBasic(key) ? 0 : Number(key.split(':')[0]) || 0 }, aisle: row.aisle }))
  return [...often, ...USUAL.filter((u) => !often.some((o) => o.product.key === u.product.key))].slice(0, SHOWN)
}
