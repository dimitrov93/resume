import assert from 'node:assert/strict'
import { test } from 'node:test'
import { OWN, fromAbout, fromStore, isAbout, sourceLine, sourceOf, sourceSummary } from './source.ts'
import { typicalPrice } from './typical.ts'
import { aboutTotal, fairTotal, usualProduct } from './units.ts'

const item = (price: number | null, price_from: string | null = null) => ({ price, price_from, amount: 1, unit: 'pc' as const })

test('a price says where it is from', () => {
  assert.equal(sourceOf(fromStore('lidl', 'Банани на кг')), 'от Lidl')
  assert.equal(sourceOf(fromAbout('eBag')), '')
  assert.ok(isAbout(fromAbout('eBag')) && !isAbout(OWN))
  assert.equal(sourceOf(OWN), 'твоя цена')
  assert.equal(sourceOf(null), '')
  assert.equal(sourceLine('Kaufland: Банани на кг'), 'Цената е от Kaufland, „Банани на кг“.')
})

test('a list counts its sources', () => {
  assert.equal(sourceSummary([item(1, 'Lidl: Мляко'), item(1, 'Kaufland: Хляб'), item(1, 'Kaufland: Сол'), item(2, fromAbout('eBag')), item(3, OWN), item(null)]), '2 цени от Kaufland, 1 от Lidl, 1 ориентировъчна, 1 твоя, 1 без цена')
})

test('a sum with missing prices does not pass for the whole sum', () => {
  assert.equal(aboutTotal([item(1), item(2)]), 'около 3,00 €')
  assert.equal(aboutTotal([item(1), item(2), item(null)]), 'поне 3,00 €')
  assert.equal(fairTotal([item(0.2), item(null), item(null)]), 0)
  assert.equal(aboutTotal([item(0.2), item(null)]), '')
})

test('products the stores do not report have an approximate price', () => {
  assert.deepEqual(typicalPrice('Тахан', 'g'), { price: 12.53, shop: 'bhouse.eu' })
  assert.equal(typicalPrice('тахан', 'pc')?.price, 3.76)
  assert.equal(typicalPrice('Тахан', 'ml'), null)
  assert.equal(typicalPrice('Няма такова', 'g'), null)
})

test('a word made from the name is another product', () => {
  const p = (title: string, price: number) => ({ title, category: 40, price })
  assert.equal(usualProduct('Какао', 'g', [p('Плод в какаова глазура 100 г', 2)]), null)
  assert.equal(usualProduct('Домати', 'g', [p('Доматено пюре 100 г', 2), p('Домати 500 г', 1)])?.product.title, 'Домати 500 г')
})

test('loose goods and packs of unknown weight have only one kind of price', () => {
  assert.equal(typicalPrice('Патладжан', 'pc'), null)
  assert.equal(typicalPrice('Патладжан', 'kg')?.price, 2.1)
  assert.equal(typicalPrice('Копър', 'pc')?.price, 0.5)
  assert.equal(typicalPrice('Копър', 'g'), null)
})
