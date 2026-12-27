import { CHAINS, type Chain } from './catalog.ts'
import { costOf, type Unit } from './units.ts'

export type Offered = { name: string; amount: number; unit: Unit; prices: Record<Chain, number | null> }

/** What every store asks for the products that all of them have, cheapest first. A store without prices is left out of the sum. */
export function compareStores(items: Offered[]) {
  const costs = items.map((i) => Object.fromEntries((Object.keys(CHAINS) as Chain[]).map((c) => [c, costOf({ ...i, price: i.prices[c] })])) as Record<Chain, number | null>)
  const stores = (Object.keys(CHAINS) as Chain[]).map((chain) => ({ chain, known: costs.filter((c) => c[chain] !== null).length }))
  const some = stores.filter((s) => s.known)
  const shared = costs.filter((c) => some.every((s) => c[s.chain] !== null))
  const totals = stores.map((s) => ({ ...s, total: s.known && shared.length ? shared.reduce((sum, c) => sum + (c[s.chain] ?? 0), 0) : null }))
  return { costs, shared: some.length > 1 ? shared.length : 0, stores: totals.sort((a, b) => (a.total ?? Infinity) - (b.total ?? Infinity) || b.known - a.known) }
}
