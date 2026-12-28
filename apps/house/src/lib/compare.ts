import { CHAIN_IDS, isDrugstore, type Chain } from './catalog.ts'
import { costOf, type Unit } from './units.ts'

export type Offered = { name: string; amount: number; unit: Unit; prices: Record<Chain, number | null> }

/** What every store asks for the products that all of them have, cheapest first. A store without prices is left out of the sum, and so is a drugstore that would make the food stores compare fewer products. */
export function compareStores(items: Offered[]) {
  const costs = items.map((i) => Object.fromEntries(CHAIN_IDS.map((c) => [c, costOf({ ...i, price: i.prices[c] })])) as Record<Chain, number | null>)
  const stores = CHAIN_IDS.map((chain) => ({ chain, known: costs.filter((c) => c[chain] !== null).length }))
  const inAll = (chains: Chain[]) => costs.filter((c) => chains.every((chain) => c[chain] !== null))
  const some = stores.filter((s) => s.known && !isDrugstore(s.chain)).map((s) => s.chain)
  for (const { chain, known } of stores) if (known && isDrugstore(chain) && (!some.length || inAll([...some, chain]).length === inAll(some).length)) some.push(chain)
  const shared = inAll(some)
  const totals = stores.map((s) => ({ ...s, total: some.includes(s.chain) && shared.length ? shared.reduce((sum, c) => sum + (c[s.chain] ?? 0), 0) : null }))
  return { costs, shared: some.length > 1 ? shared.length : 0, stores: totals.sort((a, b) => (a.total ?? Infinity) - (b.total ?? Infinity) || b.known - a.known) }
}
