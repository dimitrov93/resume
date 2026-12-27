// Reads the public offer pages of Kaufland and Lidl. They have products that the official price data leaves out.
export type Offer = {
  code: string
  /** Other article numbers of the same product (Lidl). */
  codes: string[]
  title: string
  /** One of my own categories (201-213), or null when it is not something for a shopping list. */
  category: number | null
  price: number | null
  old: number | null
  card: number | null
  starts: string
  ends: string
}

export const WEB = { fruit: 201, dairy: 202, meat: 203, bread: 204, pantry: 205, sweets: 206, coffee: 207, drinks: 208, home: 209, hygiene: 210, baby: 211, other: 212, frozen: 213 }

const SECTIONS: [RegExp, number][] = [
  [/плод/, WEB.fruit],
  [/млечни|сирена|яйца/, WEB.dairy],
  [/месо|риба/, WEB.meat],
  [/замразени/, WEB.frozen],
  [/хляб|тестени/, WEB.bread],
  [/консерви|основни храни|масла|мюсли|охладени/, WEB.pantry],
  [/кафе/, WEB.coffee],
  [/снакс|сладки/, WEB.sweets],
  [/напитки|бира|вино/, WEB.drinks],
  [/грижа за дома/, WEB.home],
  [/дрогерия|козметика/, WEB.hygiene],
  [/бебета/, WEB.baby],
  [/любимци/, WEB.other],
]
/** The stores put different things in one section (coffee with crisps, shampoo with cat food), so the name decides too. */
export function categoryOf(section: string, title: string): number | null {
  const s = section.toLowerCase()
  const t = title.toLowerCase()
  if (/дрогерия/.test(s)) {
    if (/котк|котеш|куче|whiskas|pedigree|felix|friskies|purina|домашни любимци/.test(t)) return WEB.other
    if (/памперс|пелени|бебе|бебеш|pampers|huggies/.test(t)) return WEB.baby
    if (/препарат|пране|перил|омекотител|хартия|съдо|миялна|торби|белина|почиств|салфетки|ароматизатор|освежител|гъб[аи]|фолио|капсули|кърпи за под/.test(t)) return WEB.home
    return WEB.hygiene
  }
  if (/кафе.*захарни/.test(s)) return /кафе|чай|какао|капучино|нес3в1|3в1/.test(t) ? WEB.coffee : WEB.sweets
  if (/основни храни|консерви|охладени/.test(s) && /хляб|питк|козунак|тортил|баниц|точени кори|тесто|багет|кроасан/.test(t)) return WEB.bread
  return SECTIONS.find(([word]) => word.test(s))?.[1] ?? null
}

const NOISE = /(?:,\s*)?(?:различни (?:видове|вкусове|аромати|сортове)|от (?:свежата витрина|нашата пекарна))|\d+(?:[.,]\d+)?\s*%\s*(?:vol|алк)\.?/gi
/** "РОДОПЕЯ" and "K-CLASSIC" become "Родопея" and "K-Classic"; short marks such as "XXL" stay. */
const calm = (s: string) => s.replace(/[A-ZА-Я][A-ZА-Я'’]{3,}/g, (w) => w[0] + w.slice(1).toLowerCase())
const one = (s: unknown) => String(s ?? '').replace(/\\n|\s+/g, ' ').trim()
const HAS_SIZE = /\d\s*(?:кг|гр?|мл|л|бр)(?![а-я])/i

/** "400 g/опаковка" is a size, "за kg" means loose. */
export function sizeOf(text: string) {
  const s = one(text).split('/')[0].replace(/kg/gi, 'кг').replace(/ml/gi, 'мл').replace(/(\d\s*)g\b/gi, '$1г').replace(/(\d\s*)l\b/gi, '$1л').replace(/ в опаковка$/i, '').replace(/(\d)\.(\d)/g, '$1,$2').trim()
  if (/^(?:за |на )?кг$/i.test(s)) return 'на кг'
  return /\d/.test(s) ? s : ''
}
export function titleOf(name: string, size: string) {
  const clean = calm(one(name).replace(NOISE, ' ')).replace(/\s+/g, ' ').replace(/[\s,]+$/, '').trim()
  const unit = sizeOf(size)
  return unit && !HAS_SIZE.test(clean) ? `${clean} ${unit}` : clean
}

export function money(value: unknown): number | null {
  const m = String(value ?? '').match(/^\s*(\d+(?:[.,]\d+)?)\s*€?\s*$/)
  const n = m ? Number(m[1].replace(',', '.')) : 0
  return n > 0 && n < 10000 ? n : null
}

/** The JSON array that starts right after `mark`. */
export function arrayAfter(text: string, mark: string): unknown[] {
  const from = text.indexOf(mark)
  if (from < 0) throw new Error(`"${mark}" is not on the page`)
  const start = text.indexOf('[', from)
  let depth = 0
  let quoted = false
  for (let i = start; i < text.length; i++) {
    const c = text.charCodeAt(i)
    if (quoted) {
      if (c === 92) i++
      else if (c === 34) quoted = false
    } else if (c === 34) quoted = true
    else if (c === 91) depth++
    else if (c === 93 && --depth === 0) return JSON.parse(text.slice(start, i + 1))
  }
  throw new Error('The page is cut off')
}

// deno-lint-ignore no-explicit-any -- the shapes belong to the stores
type Any = any

export function readKaufland(html: string): Offer[] {
  const found = new Map<string, Offer>()
  for (const cycle of arrayAfter(html, '"cycles":') as Any[])
    for (const section of cycle.categories ?? [])
      for (const o of section.offers ?? []) {
        // "Take 2 + 1" shows the price of all three together.
        if (!o.klNr || !o.title || /\d\s*\+\s*\d/.test(o.detailTitle ?? '')) continue
        const title = titleOf(`${o.title} ${o.subtitle ?? ''}`, o.unit ?? '')
        const category = section.main ? categoryOf(section.displayName ?? '', title) : null
        const id = `${o.klNr} ${o.dateFrom}`
        const before = found.get(id)
        if (before) {
          before.category ??= category
          continue
        }
        const price = money(o.formattedPrice)
        const card = money(o.loyaltyFormattedPrice)
        if (price === null && card === null) continue
        found.set(id, { code: o.klNr, codes: [], title, category, price, old: money(o.formattedOldPrice) ?? money(o.loyaltyFormattedOldPrice), card, starts: o.dateFrom, ends: o.dateTo })
      }
  return [...found.values()]
}

const day = (seconds: unknown) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia' }).format(new Date(Number(seconds) * 1000))

export function readLidl(items: Any[]): Offer[] {
  return items.flatMap((item) => {
    const d = item?.gridbox?.data
    if (!d?.productId || !d.fullTitle || !d.storeStartDate || !d.storeEndDate) return []
    const plus = d.lidlPlus?.[0]?.price
    const title = titleOf(d.fullTitle, d.price?.packaging?.text ?? plus?.packaging?.text ?? '')
    const section = String(d.keyfacts?.wonCategoryPrimary ?? '').split('/')[2] ?? ''
    return [{ code: `web${d.productId}`, codes: (d.ians ?? []).map(String), title, category: categoryOf(section, title), price: money(d.price?.price), old: money(d.price?.oldPrice) ?? money(plus?.oldPrice), card: money(plus?.price), starts: day(d.storeStartDate), ends: day(d.storeEndDate) }]
  })
}
