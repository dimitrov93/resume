import assert from 'node:assert/strict'
import { test } from 'node:test'
import { convert, costOf, less, more, priceFor, readNumber, scale, showAmount, showPrice, totalOf, unitOfTitle, usualProduct, type Unit } from './units.ts'

const usualPrice = (name: string, unit: Unit, products: Parameters<typeof usualProduct>[2]) => usualProduct(name, unit, products)?.price ?? null

test('a big tin at the counter is priced per kilogram', () => {
  assert.equal(unitOfTitle('Маслини гръцка салата 10 кг', 62), 'kg')
  assert.equal(unitOfTitle('Ка кашкавал с маслини 7 кг', 10), 'kg')
  assert.equal(unitOfTitle('Салатен боб 680 г', 46), 'pc')
  assert.equal(unitOfTitle('Сирене краве 800 г', 9), 'pc')
})

test('loose products are sold by weight, packages by piece', () => {
  for (const [title, category] of [['Домати на кг', 54], ['Домати червени', 54], ['КФМ Филе Елена Резерва, кг, вак. МР', 27], ['Ципура чистена прясна кг Турция', 30], ['Свински врат с кост', 21]] as const) assert.equal(unitOfTitle(title, category), 'kg', title)
  for (const [title, category] of [['Моркови в мрежа', 56], ['Картофи 2 кг', 61], ['Захар 1 кг', 38], ['Milka шоколад 100 г', 69], ['Кайма смес 500 г', 25]] as const) assert.equal(unitOfTitle(title, category), 'pc', title)
})

test('a product of about some size is priced per kilogram', () => {
  assert.equal(unitOfTitle('Елена краве сирене вак. ~500 г', 7), 'g')
  assert.equal(costOf({ amount: 500, unit: 'g', price: 12 }), 6)
})

test('steps, conversion and reading fit the unit', () => {
  assert.equal(more(0, 'kg'), 1)
  assert.equal(more(1, 'kg'), 1.5)
  assert.equal(less(0.5, 'kg'), 0)
  assert.equal(more(200, 'g'), 300)
  assert.equal(convert(1.5, 'kg', 'g'), 1500)
  assert.equal(convert(3, 'pc', 'kg'), 1)
  assert.equal(readNumber('1,25'), 1.25)
  assert.equal(readNumber('0'), null)
  assert.equal(showAmount(1.5, 'kg'), '1,5 кг')
  assert.equal(showPrice(2.1, 'g'), '2,10 €/кг')
})

test('the total uses the price per kilogram for grams and skips unknown prices', () => {
  const items = [{ amount: 2, unit: 'pc', price: 1.5 }, { amount: 300, unit: 'g', price: 10 }, { amount: 1, unit: 'pc', price: null }] as const
  assert.equal(costOf(items[1]), 3)
  assert.equal(totalOf([...items]), 6)
})

test('a plain product takes the middle store price in its unit', () => {
  const p = (title: string, category: number, price: number) => ({ title, category, price })
  assert.equal(usualPrice('Домати', 'kg', [p('Домати на кг', 54, 2), p('Домати червени', 54, 3), p('Домати на клонка на кг', 54, 4), p('Краставици на кг', 58, 9)]), 3)
  assert.equal(usualPrice('Кайма', 'kg', [p('Кайма смес 500 г', 25, 4)]), 8)
  assert.equal(usualPrice('Сол', 'pc', [p('Солети 40 г', 1, 1)]), null)
})

test('a package gives a price per kilogram for recipes', () => {
  assert.equal(priceFor({ title: 'Ориз бисерен 500 г', category: 33, price: 1 }, 'g'), 2)
  assert.equal(priceFor({ title: 'Прясно мляко 1 л', category: 6, price: 1.5 }, 'ml'), 1.5)
  assert.equal(priceFor({ title: 'Прясно мляко 1 л', category: 6, price: 1.5 }, 'g'), null)
})

test('portions change the amount to something that can be bought', () => {
  assert.equal(scale(3, 'pc', 1.5), 5)
  assert.equal(scale(2, 'pc', 0.5), 1)
  assert.equal(scale(500, 'g', 1.5), 750)
  assert.equal(scale(1, 'kg', 1.25), 1.25)
  assert.equal(scale(0.5, 'pc', 1), 0.5)
})

test('eggs have a price for one egg', () => {
  const box = (title: string, price: number) => ({ title, category: 31, price })
  assert.equal(usualPrice('Яйца', 'pc', [box('Яйца M10 подово отглеждане', 3), box('Мизия Кокоши яйца М6 броя', 1.8), box('Пресни яйца 30 бр.', 6)]), 0.3)
})
