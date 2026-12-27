export type Unit = 'pc' | 'kg' | 'g' | 'l' | 'ml'

/** `per` is what the price is for, `factor` turns the amount into it. */
export const UNITS: Record<Unit, { name: string; short: string; per: 'pc' | 'kg' | 'l'; factor: number; first: number; step: number }> = {
  pc: { name: 'Брой', short: 'бр', per: 'pc', factor: 1, first: 1, step: 1 },
  kg: { name: 'Килограм', short: 'кг', per: 'kg', factor: 1, first: 1, step: 0.5 },
  g: { name: 'Грам', short: 'г', per: 'kg', factor: 0.001, first: 200, step: 100 },
  l: { name: 'Литър', short: 'л', per: 'l', factor: 1, first: 1, step: 0.5 },
  ml: { name: 'Милилитър', short: 'мл', per: 'l', factor: 0.001, first: 500, step: 100 },
}

const round = (n: number) => Math.round(n * 1000) / 1000
export const showNumber = (n: number) => String(round(n)).replace('.', ',')
export const showAmount = (amount: number, unit: Unit) => `${showNumber(amount)} ${UNITS[unit].short}`
export const showMoney = (n: number) => `${n.toFixed(2).replace('.', ',')} €`
export const showPrice = (price: number, unit: Unit) => showMoney(price) + (UNITS[unit].per === 'pc' ? '' : `/${UNITS[UNITS[unit].per].short}`)

export const more = (amount: number, unit: Unit) => (amount ? Math.min(99999, round(amount + UNITS[unit].step)) : UNITS[unit].first)
/** 0 means remove. */
export const less = (amount: number, unit: Unit) => Math.max(0, round(amount - UNITS[unit].step))

/** Kilograms to grams keeps the quantity; pieces to kilograms starts over. */
export const convert = (amount: number, from: Unit, to: Unit) =>
  UNITS[from].per === UNITS[to].per ? round((amount * UNITS[from].factor) / UNITS[to].factor) : UNITS[to].first

/** Reads "1,5" or "1.5"; null when it is not a number above zero. */
export function readNumber(text: string) {
  const n = Number(text.trim().replace(',', '.'))
  return text.trim() && Number.isFinite(n) && n > 0 && n < 100000 ? round(n) : null
}

type Priced = { amount: number; unit: Unit; price: number | null }
export const costOf = (i: Priced) => (i.price === null ? null : i.price * i.amount * UNITS[i.unit].factor)
export const totalOf = (items: Priced[]) => items.reduce((sum, i) => sum + (costOf(i) ?? 0), 0)

const SIZE = /(\d+(?:[.,]\d+)?)\s*(кг|kg|гр|г|gr|g|мл|ml|л|l)(?![a-zа-я])/i

/** Loose fruit, vegetables and fresh meat are priced per kilogram; everything in a package is a piece. */
export function unitOfTitle(title: string, category: number): Unit {
  // "~300 г" is about the size of one piece; its price is for a kilogram.
  if (/~\s*\d/.test(title)) return 'g'
  if (/(^|[^а-яa-z])кг(?![а-яa-z\d])/i.test(title.replace(/\d\s*кг/gi, '')) || /гастро/i.test(title)) return 'kg'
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
  return n >= 0.05 ? Math.round((p.price / n) * 100) / 100 : null
}

/** A usual price for a plain product: the middle price of the store products that have all its words. */
export function usualPrice(name: string, unit: Unit, products: Sold[]) {
  // The stores call it "маслиново масло".
  const stems = (/^зехтин$/i.test(name) ? 'маслиново масло' : name.toLowerCase()).split(' ').map((w) => (w.length > 4 ? w.slice(0, -1) : w))
  const prices = products
    .filter((p) => {
      // "Chocolate with almonds" is not the price of almonds.
      const parts = p.title.toLowerCase().split(/ (?:с|със|и) |[&+]/)[0].split(/[^a-zа-я0-9]+/)
      return stems.every((s) => parts.some((x) => (s.length > 3 ? x.startsWith(s) : x === s)))
    })
    .map((p) => {
      const price = priceFor(p, unit)
      // Eggs are counted one by one, and the stores write the size of the box as "10 бр" or "M10".
      return price !== null && EGGS.test(name) && unit === 'pc' ? Math.round((price / Number(p.title.match(/(?:^|\D)(6|10|12|15|20|30)(?!\d)/)?.[1] ?? 10)) * 100) / 100 : price
    })
    .filter((n) => n !== null)
    .sort((a, b) => a - b)
  return prices.length ? prices[Math.floor((prices.length - 1) / 2)] : null
}

/** An amount for more or fewer portions, in steps that can be bought or measured. */
export function scale(amount: number, unit: Unit, factor: number) {
  if (factor === 1) return amount
  const n = amount * factor
  return unit === 'pc' ? Math.max(1, Math.ceil(n - 0.01)) : unit === 'g' || unit === 'ml' ? Math.max(1, Math.round(n)) : Math.max(0.05, Math.round(n * 20) / 20)
}
