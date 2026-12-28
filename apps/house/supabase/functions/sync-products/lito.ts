// The shop Лито in Montana (lito.bg): toys, party, school and baby things. Its shop page gives the products as public JSON.
import { keyOf, tidy } from './names.ts'

export type LitoProduct = { id: number; name: string; prices: { price: string; regular_price: string; currency_minor_unit: number }; categories: { id: number }[]; is_in_stock: boolean }

const PAGE = 100
export const litoPage = (page: number) => `https://lito.bg/wp-json/wc/store/v1/products?per_page=${PAGE}&orderby=id&order=asc&_fields=id,name,prices,categories,is_in_stock&page=${page}`
export const isLastPage = (found: unknown[]) => found.length < PAGE

/** Our numbers for its shelves; the groups in catalog.ts use them. */
const TOYS = 301, PARTY = 302, SCHOOL = 303, BABY = 304
const has = (p: LitoProduct, ...ids: number[]) => p.categories.some((c) => ids.includes(c.id))
/** Its shelves by number: 6 and 9-17 fireworks, 36 party, 94 baby, 8 toys, 95 and 97 school. A schoolbag in a set for drawing is a toy. */
const shelfOf = (p: LitoProduct) =>
  has(p, 36, 6, 9, 10, 11, 12, 17) ? PARTY : has(p, 94) ? BABY : has(p, 95, 97) && !has(p, 8) ? SCHOOL : TOYS

const SIGNS: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' }
const plain = (s: string) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&([a-z]+);/g, (all, n) => SIGNS[n] ?? all)

/** Balloons and candles in many colours have one name; they get one key, so they are one product with the lowest price. */
export function readLito(found: LitoProduct[]) {
  return found.filter((p) => p.is_in_stock && Number(p.prices.price) > 0).map((p) => {
    const money = (s: string) => Number(s) / 10 ** p.prices.currency_minor_unit
    const [now, usual] = [money(p.prices.price), money(p.prices.regular_price)]
    const name = plain(p.name).replace(/\s+/g, ' ').trim()
    const title = tidy(name, 'lito')
    const category = shelfOf(p)
    return { code: String(p.id), name, title, key: keyOf(title, category), category, price: Math.max(now, usual), promo: now < usual ? now : null }
  })
}
