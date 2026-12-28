export type Unit = 'pc' | 'kg' | 'g' | 'l' | 'ml'

/** `per` is what the price is for, `factor` turns the amount into it. */
export const UNITS: Record<Unit, { name: string; short: string; per: 'pc' | 'kg' | 'l'; factor: number; first: number; step: number }> = {
  pc: { name: 'Брой', short: 'бр', per: 'pc', factor: 1, first: 1, step: 1 },
  kg: { name: 'Килограм', short: 'кг', per: 'kg', factor: 1, first: 1, step: 0.5 },
  g: { name: 'Грам', short: 'г', per: 'kg', factor: 0.001, first: 200, step: 100 },
  l: { name: 'Литър', short: 'л', per: 'l', factor: 1, first: 1, step: 0.5 },
  ml: { name: 'Милилитър', short: 'мл', per: 'l', factor: 0.001, first: 500, step: 100 },
}

/** Amounts are kept to a gram, money to a cent. */
export const roundAmount = (n: number) => Math.round(n * 1000) / 1000
export const roundMoney = (n: number) => Math.round(n * 100) / 100
export const showNumber = (n: number) => String(roundAmount(n)).replace('.', ',')
export const showAmount = (amount: number, unit: Unit) => `${showNumber(amount)} ${UNITS[unit].short}`
export const showMoney = (n: number) => `${n.toFixed(2).replace('.', ',')} €`
export const showPrice = (price: number, unit: Unit) => showMoney(price) + (UNITS[unit].per === 'pc' ? '' : `/${UNITS[UNITS[unit].per].short}`)

export const more = (amount: number, unit: Unit) => (amount ? Math.min(99999, roundAmount(amount + UNITS[unit].step)) : UNITS[unit].first)
/** 0 means remove. */
export const less = (amount: number, unit: Unit) => Math.max(0, roundAmount(amount - UNITS[unit].step))

/** Kilograms to grams keeps the quantity; pieces to kilograms starts over. */
export const convert = (amount: number, from: Unit, to: Unit) =>
  UNITS[from].per === UNITS[to].per ? roundAmount((amount * UNITS[from].factor) / UNITS[to].factor) : UNITS[to].first

/** Reads "1,5" or "1.5"; null when it is not a number above zero. */
export function readNumber(text: string) {
  const n = Number(text.trim().replace(',', '.'))
  return text.trim() && Number.isFinite(n) && n > 0 && n < 100000 ? roundAmount(n) : null
}

/** Like readNumber, to the cent; something can be free. */
export const readMoney = (text: string) => (/^\s*0+([.,]0*)?\s*$/.test(text) ? 0 : ((n) => n && roundMoney(n))(readNumber(text)))

type Priced = { amount: number; unit: Unit; price: number | null }
export const costOf = (i: Priced) => (i.price === null ? null : i.price * i.amount * UNITS[i.unit].factor)
/** What the receipt says, or else the same by the price. */
export const paidOr = (i: Priced & { paid?: number | null }) => i.paid ?? costOf(i)
export const totalOf = (items: Priced[]) => items.reduce((sum, i) => sum + (costOf(i) ?? 0), 0)
/** The sum, or 0 when half or more of the products have no price and it would mislead. */
export const fairTotal = (items: Priced[]) => (items.filter((i) => i.price !== null).length * 2 > items.length ? totalOf(items) : 0)
/** "около 4,52 €", or "поне 3,10 €" when some prices are missing. Empty when there is nothing honest to show. */
export const aboutTotal = (items: Priced[]) => (fairTotal(items) ? `${items.some((i) => i.price === null) ? 'поне' : 'около'} ${showMoney(fairTotal(items))}` : '')

const SIZE = /(\d+(?:[.,]\d+)?)\s*(кг|kg|гр|г|gr|g|мл|ml|л|l)(?![a-zа-я])/i
/** The first size in a text, in kilograms or litres. */
export function sizeOf(text: string): { amount: number; per: 'kg' | 'l' } | null {
  const size = text.match(SIZE)
  if (!size) return null
  const n = Number(size[1].replace(',', '.'))
  return n ? { amount: /^(кг|kg|л|l)$/i.test(size[2]) ? n : n / 1000, per: /^(кг|kg|г|g)/i.test(size[2]) ? 'kg' : 'l' } : null
}

const COUNTER = new Set([6, 8, 9, 10, 11, 12, 13, 14, 27, 28])
/** Loose fruit, vegetables and fresh meat are priced per kilogram; everything in a package is a piece. */
export function unitOfTitle(title: string, category: number): Unit {
  // Toys and party things: "до 25 кг" there is not a price for a kilogram.
  if (category > 300) return 'pc'
  // "~300 г" is about the size of one piece; its price is for a kilogram.
  if (/~\s*\d/.test(title)) return 'g'
  if (/(^|[^а-яa-z])кг(?![а-яa-z\d])/i.test(title.replace(/\d\s*кг/gi, '')) || /гастро/i.test(title)) return 'kg'
  // Olives, cheese and cold cuts from the counter: "Маслини 10 кг" is the size of the tin and the price is for a kilogram.
  const size = title.match(SIZE)
  const grams = size && /^(кг|kg|г|g)/i.test(size[2]) ? Number(size[1].replace(',', '.')) * (/^(кг|kg)$/i.test(size[2]) ? 1000 : 1) : 0
  if (category === 62 ? !grams || grams > 1500 : COUNTER.has(category) && grams > 1500) return 'kg'
  const loose = (category >= 15 && category <= 26) || (category >= 50 && category <= 61)
  return loose && !SIZE.test(title) && !/мрежа|\d ?бр/i.test(title) ? 'kg' : 'pc'
}

export const EGGS = /^яйца$/i

type Sold = { title: string; category: number; price: number | null }
/** The price of a store product for 1 piece, 1 kg or 1 l: "Ориз 500 г" for 1 € is 2 € per kilogram. */
export function priceFor(p: Sold, unit: Unit) {
  const { per } = UNITS[unit]
  if (p.price === null) return null
  const sold = unitOfTitle(p.title, p.category)
  if (UNITS[sold].per === per) return p.price
  const size = per !== 'pc' && sold === 'pc' && !/\d ?[xх*] ?\d/i.test(p.title) && p.title.match(SIZE)
  if (!size || /^(кг|kg|г|g)/i.test(size[2]) !== (per === 'kg')) return null
  const n = Number(size[1].replace(',', '.')) / (/^(кг|kg|л|l)$/i.test(size[2]) ? 1 : 1000)
  return n >= 0.05 ? roundMoney(p.price / n) : null
}

/** What the stores call some plain products. */
const ALIASES: Record<string, string> = { зехтин: 'маслиново масло', 'пилешки бутчета': 'пилешко бутче' }
/** Without its ending, when it is long enough to have one. */
export const stemOf = (word: string) => (word.length > 4 ? word.slice(0, -1) : word)
/** The words of a plain name without their endings, to find it in the store titles. */
export const stemsOf = (name: string) => (ALIASES[name.toLowerCase()] ?? name.toLowerCase()).split(' ').map(stemOf)

/** Whether a store product is the plain thing with these words in its name. */
export function isNamed(title: string, stems: string[]) {
  // "Chocolate with almonds" is not the price of almonds.
  const parts = title.toLowerCase().split(/ (?:с|със|и) |[&+]/)[0].split(/[^a-zа-я0-9]+/)
  // One letter more than the name at most: "домати" is not "доматен", "какао" is not "какаова".
  return stems.every((s) => parts.some((x) => (s.length > 3 ? x.startsWith(s) && x.length <= s.length + 2 : x === s)))
}

/** The usual store product for a plain name: the one with the middle price among those that have all its words. */
export function usualProduct<T extends Sold>(name: string, unit: Unit, products: T[]) {
  const stems = stemsOf(name)
  const found = products
    .filter((p) => isNamed(p.title, stems))
    .map((p) => {
      const price = priceFor(p, unit)
      // Eggs are counted one by one, and the stores write the size of the box as "10 бр" or "M10".
      const each = price !== null && EGGS.test(name) && unit === 'pc' ? roundMoney(price / Number(p.title.match(/(?:^|\D)(6|10|12|15|20|30)(?!\d)/)?.[1] ?? 10)) : price
      return each === null ? null : { price: each, product: p }
    })
    .filter((x) => x !== null)
    .sort((a, b) => a.price - b.price)
  return found.length ? found[Math.floor((found.length - 1) / 2)] : null
}

/** An amount for more or fewer portions, in steps that can be bought or measured. */
export function scale(amount: number, unit: Unit, factor: number) {
  if (factor === 1) return amount
  const n = amount * factor
  return unit === 'pc' ? Math.max(1, Math.ceil(n - 0.01)) : unit === 'g' || unit === 'ml' ? Math.max(1, Math.round(n)) : Math.max(0.05, Math.round(n * 20) / 20)
}
