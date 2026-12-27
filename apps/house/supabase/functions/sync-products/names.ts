// Store feeds write the same product in many ways. This makes the names readable and finds the same product across stores.
export const CYR: Record<string, string> = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sht', ъ: 'a', ь: 'y', ю: 'yu', я: 'ya', ы: 'y', э: 'e' }
const LOOKALIKE: Record<string, string> = { a: 'а', b: 'в', c: 'с', e: 'е', h: 'н', k: 'к', m: 'м', o: 'о', p: 'р', t: 'т', x: 'х', y: 'у' }
const SIZE = /(\d+(?:[.,]\d+)?)\s*(кг|kg|гр|г|gr|g|мл|ml|л|l)(?![a-zа-я0-9])\.?/i
const isCyr = (s: string) => /[а-я]/i.test(s)
const fixScript = (w: string) => (isCyr(w) && /[a-z]/i.test(w) ? w.replace(/[a-z]/gi, (c) => { const r = LOOKALIKE[c.toLowerCase()]; return r ? (c === c.toLowerCase() ? r : r.toUpperCase()) : c }) : w)

/** Billa puts a supplier code first ("ДЕМ 600ГР ХЛЯБ", "658 СКУМРИЯ") and the size before the name. */
const CODE = /^(?:\d{2,3}|ДЕМ|SOC|MAP|МАП|КА|МИЛ|СИМ|СТЕ|ХАР|ДОБ|ТА|ЕЛ|СЗ|МИО|КЕН|ЛОЗ|ЛА|СОФ|ОЛИ|ДИМ|МАКРО|БЕЛ|ЧЕХ|ЧЕШ|ЕЛЕ|NN)\s+(?=[А-ЯA-Z0-9])/

export function tidy(raw: string, chain: string) {
  let s = raw.replace(/\s+/g, ' ').trim()
  if (chain === 'billa') for (let i = 0; i < 2; i++) s = s.replace(CODE, '')
  s = s.split(' ').map(fixScript).join(' ')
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
