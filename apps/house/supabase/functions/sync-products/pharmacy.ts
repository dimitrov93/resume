// Every pharmacy writes the same medicine in its own way ("АНАЛГИН ТАБЛ 500МГ Х 20 + OTC", "АНАЛГИН ТАБЛ 500 МГ 20 БР").
// This reads the brand, the form, the strength and the pack from a name, so one medicine is one product with its usual price.
import { keyOf } from './names.ts'

/** The groups of medicines in the official data. */
export const isMedicine = (category: number) => category >= 86 && category <= 101
/** Given by a doctor, so not something for a shopping list. */
const VACCINES = 93
const INJECTED = /(?:^|[^а-я])(?:амп|инж|шприц|шпр|фл|вливки)(?![а-я])/
const MAKERS = /(?:^|\s)(?:otc|отс|usp|bms|сф|ак|ak|байер|тф|чф|софарма|актавис|тева|химакс|купро|екофарма?|полфарма|фортекс|fortex|данс[оъ]н|алкалоид|крка|биокодекс|берлин\s+хими|майлан|чайкафарма|stada|стада|опаковка|кутия|блистер|рувексин|бестамед|адифарм|екофарм|бхфз)(?=\s|$)/g
const FORMS: [RegExp, string][] = [
  [/табл|таб|тбл|тб|др|драже/, 'таблетки'],
  [/капс|капсули/, 'капсули'],
  [/саше|сашет[аи]?|прахчета/, 'сашета'],
  [/суп|супп|супоз|супозитории|свещички|песари/, 'свещички'],
  [/унг|унгв|маз/, 'маз'],
  [/крем/, 'крем'],
  [/ем[ъу]лгел|гел/, 'гел'],
  [/шампоан/, 'шампоан'],
  [/сироп/, 'сироп'],
  [/сусп|суспензия/, 'суспензия'],
  [/ш?с?прей|шпрей/, 'спрей'],
  [/капки/, 'капки'],
  [/сол|солуцио|разтвор|р-р/, 'разтвор'],
]
const word = (r: RegExp) => new RegExp(`(^|\\s)(?:${r.source})(?=\\s|$)`)
/** Words that only repeat what the form says. */
const EXTRA = /(?:^|\s)(?:филм|обв|еф|ефф|ефер|дъвч|ородисп|перор|назал|за\s+смучене|за\s+нос|за\s+уши|р-р|вт|мл|х|x|бр)(?=\s|$)/g

/** The title of one medicine, or null for what is not bought from a shelf. */
export function medicineTitle(raw: string) {
  let s = ` ${raw.toLowerCase()} `
  if (INJECTED.test(s) || s.includes('бъндел')) return null
  s = s
    .replace(/[*+()"“”]|\s-\s/g, ' ')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/\.(?!\d)|(?<=[а-я])[.,]|,/g, ' ')
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, ' ')
    // "СПРЕЙ /10МЛ" and "500МГ /20БР" are packs, "100МГ/5МЛ" is a strength.
    .replace(/\/(\d+) ?(?:бр|табл)(?![а-я])/g, ' $1 бр ')
    .replace(/\d+ ?гр?\/100 ?гр?(?![а-я])/g, ' ')
    .replace(/(?<=%|(?<!\d ?)[а-я]{3})\/(?=\d)/g, ' ')
    .replace(/(\d)\s?(мг|мкг|мл|гр|г|л|%)(?![а-я])/g, (_, n, unit) => `${n} ${unit === 'гр' ? 'г' : unit} `)
    // How strong a syrup, a gel or a spray is: "20 мг/мл" says the same as "20 мг".
    .replace(/ \/(?:мл|гр?|доза)(?![а-я])/g, ' ')
    .replace(/ (?:[хx] ?)(?=\d)/g, ' х')
  const take = (r: RegExp) => {
    const found = [...s.matchAll(r)]
    s = s.replace(r, ' ')
    return found
  }
  const count = take(/ х(\d+)(?= )(?! (?:г|мл) )(?: бр(?= ))?| (\d+) ?бр(?= )/g).map((m) => Number(m[1] ?? m[2]))[0]
  const strength = take(/(?<=[ /]|^)(\d+(?:\.\d+)?) (мг|мкг|%) (?:\/(\d+) мл )?/g)
  const pack = take(/ х?(\d+(?:\.\d+)?) (мл|г|л)(?= )/g)[0]
  s = s.replace(/\//g, ' ').replace(/\s+/g, ' ')
  const form = FORMS.find(([r]) => word(r).test(s))
  if (form) s = s.replace(word(form[0]), ' ')
  const brand = s.replace(/ /g, '  ').replace(MAKERS, ' ').replace(EXTRA, ' ').replace(/\s+/g, ' ').trim().replace('спирт етилов', 'етилов спирт').replace('витамин ц', 'витамин C').replace('инстат', 'инстант')
  if (!brand) return null
  const [first] = strength
  const strong = first && `${[...new Set(strength.map((m) => Number(m[1])))].join('/')}${first[2] === '%' ? '' : ' '}${first[2]}${first[3] ? `/${first[3]} мл` : ''}`
  const title = [brand, form?.[1], strong, pack && `${Number(pack[1])} ${pack[2]}`, count > 1 && `${count} бр`].filter(Boolean).join(' ')
  return title[0].toUpperCase() + title.slice(1)
}

type Row = { name: string; category: number; price: number | null }
/** One product for every medicine, with the middle price of the pharmacies that sell it. `chains` has the rows of every pharmacy chain. */
export function readMedicines(chains: Row[][]) {
  const found = new Map<string, { title: string; category: number; prices: number[] }>()
  for (const rows of chains) for (const { name, category, price } of rows) {
    const title = price !== null && isMedicine(category) && category !== VACCINES && medicineTitle(name)
    if (!title) continue
    const words = keyOf(title, 0)
    const same = found.get(words)
    if (same) same.prices.push(price)
    else found.set(words, { title, category, prices: [price] })
  }
  return [...found.values()].map(({ title, category, prices }) => {
    const sorted = prices.sort((a, b) => a - b)
    const middle = (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2
    return { title, category, price: Math.round(middle * 100) / 100 }
  })
}
