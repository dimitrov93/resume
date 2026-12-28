import { CHAINS, type Chain } from './catalog.ts'
import { many } from './text.ts'
import type { Item } from './types'

/** Where a price is from, kept with the product as "Kaufland: Банани на кг". The part before ":" is what a row shows. */
export const OWN = 'Твоя цена'
const ABOUT = 'Ориентировъчна'
export const fromStore = (chain: Chain, title: string) => `${CHAINS[chain]}: ${title}`.slice(0, 200)
export const fromReceipt = (shop: string) => (shop ? `касова бележка: ${shop}` : 'касова бележка')
export const fromAbout = (shop: string) => `${ABOUT}: ${shop}`

const labelOf = (from: string | null | undefined) => (from ?? '').split(':')[0]
export const isAbout = (from: string | null | undefined) => labelOf(from) === ABOUT
/** "от Kaufland" or "твоя цена", for after the price. An approximate price gets "около" in front of it instead. */
export function sourceOf(from: string | null | undefined) {
  const label = labelOf(from)
  return !label || label === ABOUT ? '' : label === OWN ? 'твоя цена' : `от ${label}`
}
/** The whole story for the product's own page. */
export function sourceLine(from: string | null | undefined) {
  const label = labelOf(from)
  const rest = (from ?? '').slice(label.length + 1).trim()
  if (!label) return ''
  if (label === OWN) return 'Цената си я написал ти.'
  if (label === ABOUT) return `Цената е ориентировъчна, от ${rest}. Веригите не публикуват точна.`
  return `Цената е от ${label}${rest ? `, „${rest}“` : ''}.`
}

/** "4 цени от Kaufland, 2 ориентировъчни, 1 без цена" */
export function sourceSummary(items: Pick<Item, 'price' | 'price_from'>[]) {
  const known = items.filter((i) => i.price !== null)
  const count = (label: string) => known.filter((i) => labelOf(i.price_from) === label).length
  const stores = [...new Set(known.map((i) => labelOf(i.price_from)))].filter((l) => l && l !== OWN && l !== ABOUT).map((label) => ({ label, n: count(label) })).sort((a, b) => b.n - a.n)
  return [
    ...stores.map(({ label, n }, i) => (i ? `${n} от ${label}` : `${many(n, 'цена', 'цени')} от ${label}`)),
    count(ABOUT) && many(count(ABOUT), 'ориентировъчна', 'ориентировъчни'),
    count(OWN) && many(count(OWN), 'твоя', 'твои'),
    items.length - known.length && `${items.length - known.length} без цена`,
  ].filter(Boolean).join(', ')
}
