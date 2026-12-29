// „Богат Беден" shortens the common words ("Ш-Д МИЛКА 0.090"), writes sizes in kilograms or litres without saying which, and adds the end of the barcode ("/7070/").
const WORDS: [RegExp, string][] = [
  [/(?<![А-Я])Ш-Н(?![А-Я])/g, 'ШАМПОАН'],
  [/(?<![А-Я])С-Н(?![А-Я])/g, 'САПУН'],
  [/(?<![А-Я])Ш-Д(?![А-Я])/g, 'ШОКОЛАД'],
  [/(?<![А-Я])Б-ТИ(?![А-Я])/g, 'БИСКВИТИ'],
  [/(?<![А-Я])Р-Я(?![А-Я])/g, 'РАКИЯ'],
  [/(?<![А-Я])ПЗ(?![А-Я])/g, 'ПАСТА ЗА ЗЪБИ'],
  [/(?<![А-Я])ЧЗ(?![А-Я])/g, 'ЧЕТКА ЗА ЗЪБИ'],
  [/(?<![А-Я])ТХ(?![А-Я])/g, 'ТОАЛЕТНА ХАРТИЯ'],
  [/(?<![А-Я])БВ(?![А-Я])/g, 'БЯЛО ВИНО'],
  [/(?<![А-Я])ЧВ(?=.*РОЗЕ)/gi, 'ВИНО'],
  [/(?<![А-Я])ЧВ(?![А-Я])/g, 'ЧЕРВЕНО ВИНО'],
  [/МИН\.\s*ВОДА/g, 'МИНЕРАЛНА ВОДА'],
  [/(?<=ВОДА )ГБ(?![А-Я])/g, 'ГОРНА БАНЯ'],
  [/(\d)\s*-\s*ЦА(?![А-Я])/g, '$1 БР'],
]
/** What is said about the package and the class only keeps the same product apart from the one in the other stores. */
const EXTRA = /(?<![а-я])(?:вакуум(?:-стар)?|пвц|хартиен плик|кл\.?\s*\d)(?![а-я])/gi
/** Milk, oil and vinegar, drinks, things for washing up and for the mouth, shampoo. */
const isLiquid = (category: number) => category === 6 || (category >= 42 && category <= 45) || (category >= 73 && category <= 79) || category === 81 || category === 82

function sizeOf(kilos: number, category: number) {
  const [small, big] = isLiquid(category) ? ['мл', 'л'] : ['г', 'кг']
  return kilos < 1 ? `${Math.round(kilos * 1000)} ${small}` : `${kilos} ${big}`
}

/** The name with whole words and a clear size, ready for `tidy`. */
export function spell(raw: string, category: number) {
  let s = raw
    .replace(/\s*\/\d{4}(?:\/\d{4})*\/?(?=\s|$)/g, ' ')
    .replace(/\(?\d+[.,]\d\d\s*(?:лв\.?|€)\)?/gi, '')
    .replace(/([A-Z])\s*и\s*(?=[A-Z])/g, '$1 & ')
  for (const [short, whole] of WORDS) s = s.replace(short, whole)
  s = s.replace(EXTRA, ' ')
  // "82пр" and "3.6" are per cent; "пр 0.400" is about 400 g, sold by weight.
  s = s.replace(/(\d)\s*пр(?![а-я])/gi, '$1%').replace(/(?<![а-я])пр\.?\s*(?=\d)/gi, '~')
  if (category === 7) s = s.replace(/(?<![\d.])(\d[.,]\d)(?=\s|$)(?!\s*%)/g, '$1%')
  if (category === 73) s = s.replace(/(?<![\d.])(\d\.\d)(?=\s|$)/g, '$1 л')
  // "0.220+0.030" has a gift, "0.400/0.360" is the old and the new package.
  s = s.replace(/(\d\.\d{3})\+(\d\.\d{3})/g, (_, a, b) => (Number(a) + Number(b)).toFixed(3)).replace(/(\d\.\d{3})\/\d\.\d{3}/g, '$1')
  s = s.replace(/(?<![\d.])(\d{1,2}\.\d{3})(?!\d|\s*(?:кг|гр?|мл|л)(?![а-я]))/gi, (n) => ` ${sizeOf(Number(n), category)} `)
  // White and yellow cheese from the counter, "КОФА" or "ТОСТЕР" without a size, are for a kilogram.
  if (/^(8|10|13)$/.test(String(category)) && !/~|\d\s*(?:кг|г)/i.test(s)) s += ' НА КГ'
  return s.replace(/(~|\d[хХ])\s+(?=\d)/g, '$1').replace(/\s+/g, ' ').trim().toUpperCase()
}
