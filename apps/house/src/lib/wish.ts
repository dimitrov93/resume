import { basicProduct, groupOf, isBasic, latin, priceNow, type Chain, type Product } from './catalog.ts'
import { cap } from './text.ts'
import type { Aisle } from './types'
import { EGGS, UNITS, convert, isNamed, more, priceFor, roundAmount, sizeOf, stemOf, stemsOf, type Unit } from './units.ts'

/** One product that was asked for. `words` are in its name in the store, each with its spellings; `plain` is an everyday product from the catalog. */
export type Wish = {
  name: string
  plain: string | null
  words: string[][]
  size: string | null
  amount: number | null
  unit: Unit | null
  store: Chain | null
  cheapest: boolean
  aisle: Aisle
}
/** What the `read-list` function answers. */
export type Heard = { heard: string; /** A new list was asked for. */ make?: boolean; list: string | null; items: Wish[] }

/** The product as it was said, for when no store has it. */
export const saidProduct = (w: Wish) => basicProduct(cap(w.name.trim().replace(/\s+/g, ' ')).slice(0, 120))
/** The everyday product that was meant; null for a brand or a special kind. */
export const plainProduct = (w: Wish) => {
  const product = w.plain && basicProduct(w.plain)
  return product && groupOf(product) ? product : null
}

/** The words to search for, without endings and without what would break the database filter. */
export function stemsFor(w: Wish): string[][] {
  if (plainProduct(w)) return stemsOf(w.plain!).map((s) => [s])
  return w.words
    .slice(0, 4)
    .map((spellings) => [...new Set(spellings.flatMap((s) => s.toLowerCase().split(/[^a-zа-я0-9]+/)).filter((s) => s.length > 1).map(stemOf))])
    .filter((spellings) => spellings.length)
}
/** The filter for one word. The key is in Latin letters, so "милка" also finds "Milka". */
export const filterFor = (spellings: string[]) => spellings.flatMap((s) => [`title.ilike.%${s}%`, `key.ilike.%${latin(s)}%`]).join(',')

const partsOf = (title: string) => title.toLowerCase().split(/[^a-zа-я0-9%]+/).filter((p) => /[a-zа-я]{2}/.test(p))

/** Whether a product is of the size that was said. "Two litres of milk" is how much to buy, not a size. */
const hasSize = (w: Wish, p: Product) => {
  const asked = w.size && (w.unit ?? 'pc') === 'pc' ? sizeOf(w.size) : null
  const own = asked && sizeOf(p.title)
  return asked ? !!own && own.per === asked.per && Math.abs(own.amount - asked.amount) < 0.001 : null
}
/** A plain product gives way to a real one when the cheapest was asked for, or a size that is there. */
export const prefersReal = (w: Wish, found: Product[]) => found.length > 0 && (w.cheapest || hasSize(w, found[0]) === true)

/** The found products, the likeliest first: the size that was said, then the name with the least besides the asked words. With `cheapest`, by price for the same amount. */
export function rankFound(w: Wish, found: Product[]): Product[] {
  const plain = plainProduct(w)
  const categories = plain && groupOf(plain)!.categories
  const stems = stemsFor(w)
  const fits = found.filter((p) => !categories || (categories.includes(p.category) && isNamed(p.title, stems.flat())))
  const each = (p: Product) => {
    const sold = { ...p, price: priceNow(p) }
    return priceFor(sold, 'kg') ?? priceFor(sold, 'l')
  }
  const score = (p: Product) => {
    const parts = partsOf(p.title)
    // Every spelling counts, because the AI sometimes puts two words together as if they were one.
    const starts = stems.flat().filter((s) => parts.some((x) => x.startsWith(s) || latin(x).startsWith(latin(s)))).length
    return { p, sized: hasSize(w, p) === false ? 1 : 0, extra: parts.length - 2 * starts, each: each(p) ?? Infinity, price: priceNow(p) ?? Infinity }
  }
  const by = (a: number, b: number) => (a === b ? 0 : a - b)
  return fits
    .map(score)
    .sort((a, b) => by(a.sized, b.sized) || (w.cheapest ? by(a.each, b.each) : by(a.extra, b.extra)) || by(a.price, b.price))
    .map((s) => s.p)
}

/** How much to put on the list. A package that is sold by the piece is counted: 2 l of milk in boxes of 1 l are 2. */
export function amountFor(w: Wish, p: Product, usual: Unit): { amount: number; unit: Unit } {
  const first = { amount: usual === 'pc' && EGGS.test(p.title) ? 10 : more(0, usual), unit: usual }
  if (!w.amount || w.amount < 0 || w.amount >= 100000) return first
  const said = { amount: Math.max(0.001, roundAmount(w.amount)), unit: w.unit ?? 'pc' }
  if (isBasic(p.key) || UNITS[said.unit].per === UNITS[usual].per) return said
  if (usual !== 'pc') return first
  const size = sizeOf(p.title)
  const { per } = UNITS[said.unit]
  return { amount: size && size.per === per ? Math.max(1, Math.ceil(convert(said.amount, said.unit, per) / size.amount - 0.05)) : 1, unit: 'pc' }
}

type Row = { product: Product; amount: number; unit: Unit; store: Chain | null }
/** The same product asked for twice from the same store becomes one row. */
export function joinSame<T extends Row>(rows: T[]): T[] {
  const out: T[] = []
  for (const row of rows) {
    const at = out.findIndex((r) => r.product.key === row.product.key && r.store === row.store && UNITS[r.unit].per === UNITS[row.unit].per)
    if (at < 0) out.push(row)
    else out[at] = { ...out[at], amount: roundAmount(out[at].amount + convert(row.amount, row.unit, out[at].unit)) }
  }
  return out
}
