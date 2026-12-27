import { UNITS, type Unit } from './units.ts'

/**
 * Prices for everyday products that the store data does not have, checked on 27.12.2026.
 * Name, price of the pack, how much is in it, what that is measured in, where the price is from.
 */
const TYPICAL: [string, number, number, 'kg' | 'l', string][] = [
  ['Ядково мляко', 3.83, 1, 'l', 'eBag'],
  ['Растително мляко', 3.83, 1, 'l', 'eBag'],
  ['Рикота', 2.55, 0.25, 'kg', 'eBag'],
  // The offer does not say the weight; the usual cup is 250 g.
  ['Кварк', 0.99, 0.25, 'kg', 'Lidl'],
  ['Бадеми', 15.33, 1, 'kg', 'Kaufland'],
  ['Орехи', 3.57, 0.2, 'kg', 'Kaufland'],
  ['Лешници', 3.79, 0.2, 'kg', 'Lidl'],
  ['Кедрови ядки', 3.06, 0.045, 'kg', 'eBag'],
  ['Пекан', 23.5, 1, 'kg', 'topnuts.bg'],
  ['Макадамия', 2.45, 0.06, 'kg', 'Метро'],
  ['Протеин на прах', 39, 1, 'kg', 'sportensklad.bg'],
  ['Тахан', 3.76, 0.3, 'kg', 'bhouse.eu'],
  ['Фъстъчено масло', 4.49, 0.3, 'kg', 'eBag'],
  ['Конопено семе', 4, 0.2, 'kg', 'онлайн магазини'],
  ['Чиа', 2.4, 0.2, 'kg', 'онлайн магазини'],
  ['Овесени ядки', 1.51, 0.5, 'kg', 'brainmarket.bg'],
  ['Гранола', 4.34, 0.3, 'kg', 'eBag'],
  ['Киноа', 2.66, 0.5, 'kg', 'eBag'],
  ['Кленов сироп', 8.18, 0.25, 'l', 'eBag'],
  ['Балсамов оцет', 3.5, 0.25, 'l', 'elgastro.eu'],
  ['Песто', 3.19, 0.19, 'kg', 'eBag'],
  ['Царевица', 2.3, 0.34, 'kg', 'eBag'],
  ['Черен шоколад', 3.06, 0.1, 'kg', 'eBag'],
  ['Кокосови стърготини', 1.89, 0.2, 'kg', 'rossmann.de'],
  ['Замразени боровинки', 6.44, 0.5, 'kg', 'eBag'],
  ['Какао', 2.18, 0.1, 'kg', 'eBag'],
  ['Маслини', 2.86, 0.35, 'kg', 'Lidl'],
  ['Риба тон', 2.69, 0.28, 'kg', 'Lidl'],
  ['Фурми', 1.29, 0.35, 'kg', 'Kaufland'],
  ['Козе сирене', 4.49, 0.16, 'kg', 'Kaufland'],
  ['Зелен фасул', 1.32, 0.68, 'kg', 'Kaufland'],
  ['Доматен сос', 2.3, 0.68, 'l', 'Billa'],
  // A bunch is about 100 g.
  ['Зелен лук', 0.71, 0.1, 'kg', 'Kaufland'],
  // The weight of the pack is a guess.
  ['Оризовки', 1.07, 0.12, 'kg', 'eBag'],
  ['Рукола', 1.53, 0.1, 'kg', 'eBag'],
  ['Магданоз', 0.86, 0.06, 'kg', 'eBag'],
  ['Босилек', 1.49, 0.02, 'kg', 'eBag'],
  // Sold in bunches of about 200 g.
  ['Репички', 1, 0.2, 'kg', 'борсата'],
  ['Червено зеле', 1.4, 1, 'kg', 'борсата'],
]
const byName = new Map(TYPICAL.map((t) => [t[0].toLowerCase(), t]))

/** An approximate price for 1 piece, 1 kg or 1 l. */
export function typicalPrice(name: string, unit: Unit) {
  const found = byName.get(name.toLowerCase())
  if (!found) return null
  const [, price, size, per, shop] = found
  const wanted = UNITS[unit].per
  if (wanted !== 'pc' && wanted !== per) return null
  return { price: wanted === 'pc' ? price : Math.round((price / size) * 100) / 100, shop }
}
