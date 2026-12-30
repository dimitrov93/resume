// Store feeds write the same product in many ways. This makes the names readable and finds the same product across stores.
export const CYR: Record<string, string> = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sht', ъ: 'a', ь: 'y', ю: 'yu', я: 'ya', ы: 'y', э: 'e' }
const LOOKALIKE: Record<string, string> = { a: 'а', b: 'в', c: 'с', e: 'е', h: 'н', k: 'к', m: 'м', o: 'о', p: 'р', t: 'т', x: 'х', y: 'у' }
const SIZE = /(\d+(?:[.,]\d+)?)\s*(кг|kg|гр|г|gr|g|мл|ml|л|l)(?![a-zа-я0-9])\.?/i
const isCyr = (s: string) => /[а-я]/i.test(s)
const fixScript = (w: string) => (isCyr(w) && /[a-z]/i.test(w) ? w.replace(/[a-z]/gi, (c) => { const r = LOOKALIKE[c.toLowerCase()]; return r ? (c === c.toLowerCase() ? r : r.toUpperCase()) : c }) : w)

/** Billa puts a supplier code first ("ДЕМ 600ГР ХЛЯБ", "658 СКУМРИЯ") and the size before the name. */
const CODE = /^(?:\d{2,3}|ДЕМ|SOC|MAP|МАП|КА|МИЛ|СИМ|СТЕ|ХАР|ДОБ|ТА|ЕЛ|СЗ|МИО|КЕН|ЛОЗ|ЛА|СОФ|ОЛИ|ДИМ|МАКРО|БЕЛ|ЧЕХ|ЧЕШ|ЕЛЕ|NN)\s+(?=[А-ЯA-Z0-9])/

const isDrugstore = (chain: string) => chain === 'lilly' || chain === 'dm'
/** Lilly breaks a name in two after this many letters, often in the middle of a word ("ЗЕЛЕН ЧУЦИ"). */
const LINE = 25
const wordsOf = (s: string) => s.match(/[a-zа-я]+/gi) ?? []
/** Puts the broken words together when the whole word is in other names too. */
export function unbreak(names: string[]) {
  const at = (s: string) => {
    if (s[LINE] !== ' ') return null
    const left = s.slice(0, LINE).match(/[a-zа-я]+$/i)?.[0]
    const right = s.slice(LINE + 1).match(/^[a-zа-я]+/i)?.[0]
    return left && right ? [left, right] : null
  }
  const count = new Map<string, number>()
  for (const s of names) {
    const broken = at(s)
    // The two halves say nothing about which words there are.
    const words = broken ? [...wordsOf(s.slice(0, LINE - broken[0].length)), ...wordsOf(s.slice(LINE + 1 + broken[1].length))] : wordsOf(s)
    for (const w of words) count.set(w, (count.get(w) ?? 0) + 1)
  }
  const n = (w: string) => count.get(w) ?? 0
  return names.map((s) => {
    const broken = at(s)
    return broken && n(broken.join('')) > Math.min(n(broken[0]), n(broken[1])) ? s.slice(0, LINE) + s.slice(LINE + 1) : s
  })
}

/** The drugstores write words, brands and sizes together ("хартияUltra", "пърхот300ml") and shorten the common ones. */
const apart = (s: string) =>
  s
    .replace(/([a-zа-я.]),(?=\S)/gi, '$1, ')
    .replace(/([a-z]{3,})(?=[а-я]{3})/gi, '$1 ')
    .replace(/([а-я]{3,})(?=[a-z]{3})/gi, '$1 ')
    .replace(/(^|\s)ш-н(?=\s)/gi, '$1Шампоан')
    .replace(/тоал\.\s*(?:х-я|хартия)/gi, 'Тоалетна хартия')
    .replace(/([a-zа-я]{2,})(?=\d+\s*(?:ml|g|мл|г|гр|бр)(?![a-zа-я]))/gi, '$1 ')
    .replace(/(\d)\s*ml(?![a-z])\.?/gi, '$1 мл')
    .replace(/(\d)\s*g(?![a-z])\.?/gi, '$1 г')
    .replace(/(\d)\s*бр(?![а-я])\.?/gi, '$1 бр')

/** Lidl starts some names with an empty Braille sign, which is not a space for `\s` and pushes the name to the right. */
const BLANK = /[\s\u2800]+/g

export function tidy(raw: string, chain: string) {
  let s = raw.replace(BLANK, ' ').trim()
  if (chain === 'lilly') s = s.replace(/^#\s*/, '').replace(/^[A-Z]{1,2}\d{4}\s+/, '')
  if (isDrugstore(chain)) s = apart(s)
  if (chain === 'billa') for (let i = 0; i < 2; i++) s = s.replace(CODE, '')
  // Лито writes a brand and a colour as one word ("Hape-Розово").
  s = s.split(chain === 'lito' ? /([ /-])/ : /( )/).map(fixScript).join('')
  s = s.replace(/([а-яa-z%])\.(?=[а-яa-z])/gi, '$1. ').replace(/,(?=[а-яa-z])/gi, ', ')
  const letters = s.replace(/[^a-zа-я]/gi, '')
  const caps = letters.replace(/[^A-ZА-Я]/g, '').length > letters.length * 0.8
  if (caps) {
    s = s.toLowerCase().replace(/[a-z][a-z'&]*/g, (w) => (/^(kg|g|gr|ml|l|uht|pet|xxl|bio)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1)))
    s = s.replace(/^(\d[\d.,х x*]*\s*(?:кг|гр|г|мл|л|l|ml|g|kg)\.?)\s+(.+)$/i, '$2 $1')
  }
  s = s.replace(/(\d)\s*(?:гр|г)(?![а-я])\.?/gi, '$1 г').replace(/(\d)\s*кг(?![а-я])\.?/gi, '$1 кг').replace(/(\d)\s*мл(?![а-я])\.?/gi, '$1 мл').replace(/(\d)\s*л(?![а-я])\.?/gi, '$1 л')
  s = s.replace(/([^\d\s])\s+(?:на\s+)?кг$/i, '$1 на кг').replace(/\s+/g, ' ').trim()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const DROP = new Set('ot s sas za i na br bds zgu znp nn klc kg ok plik kutiya sk1 bg'.split(' '))
const SAME: Record<string, string> = { kr: 'krave', kravi: 'krave', mlyako: 'ml', mleko: 'ml', masl: 'maslenost', kafe: 'kafe', krav: 'krave', sal: 'salamureno', shok: 'shokolad', mlech: 'mlechen', nar: 'naryazan', shamp: 'shampoan', kachkaval: 'kashkaval', prep: 'preparat', loko: 'l' }

/** Same words in any order, script or case, and the same size, give the same key. */
export function keyOf(name: string, category: number) {
  let s = name.toLowerCase()
  let size = ''
  const m = s.match(SIZE)
  if (m) {
    const n = Number(m[1].replace(',', '.'))
    const u = m[2]
    size = /^(кг|kg|л|l)$/.test(u) ? `${Math.round(n * 1000)}` : `${n}`
    s = s.replace(m[0], ' ')
  }
  s = s.replace(/(\d),(\d)/g, '$1.$2')
  const words = (s.match(/\d+(?:\.\d+)?%?|[a-zа-я]+/gi) ?? [])
    .map((w) => [...w].map((c) => CYR[c] ?? c).join(''))
    .map((w) => SAME[w] ?? w)
    .filter((w) => !DROP.has(w))
  return `${category}:${[...new Set(words)].sort().join('-')}:${size}`
}
