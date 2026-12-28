import assert from 'node:assert/strict'
import { test } from 'node:test'
import { basicProduct, type Chain, type Product } from './catalog.ts'
import { VOICE_RATE, toWav } from './wav.ts'
import { amountFor, filterFor, joinSame, plainProduct, prefersReal, rankFound, stemsFor, type Wish } from './wish.ts'

const wish = (w: Partial<Wish>): Wish => ({ name: 'Нещо', plain: null, words: [], size: null, amount: null, unit: null, store: null, cheapest: false, aisle: 'other', ...w })
const p = (title: string, price: number, category = 69): Product => ({ key: `${category}:${title}`, title, price, category, chains: ['billa'] })
const titles = (w: Partial<Wish>, found: Product[]) => rankFound(wish(w), found).map((x) => x.title)

test('only a product from the catalog is a plain one', () => {
  assert.equal(plainProduct(wish({ plain: 'Домати' }))?.key, 'basic:домати')
  assert.equal(plainProduct(wish({ plain: 'Летящо килимче' })), null)
})

test('a word is searched in both alphabets and can not break the filter', () => {
  assert.deepEqual(stemsFor(wish({ words: [['milka', 'Милка'], ['лешници),x'], ['']] })), [['milk', 'милк'], ['лешниц']])
  assert.equal(filterFor(['милк']), 'title.ilike.%милк%,key.ilike.%milk%')
})

test('the simplest name comes first, or the size that was said', () => {
  const milka = [p('Milka LU шоколад с бисквита 87 г', 1), p('Milka млечен шоколад 90 г', 2), p('Milka шоколад 300 г', 5)]
  const words = [['milka', 'милка'], ['шоколад']]
  assert.equal(titles({ words }, milka)[0], 'Milka шоколад 300 г')
  assert.equal(titles({ words, size: '90 г' }, milka)[0], 'Milka млечен шоколад 90 г')
})

test('two words given as one still find the right product', () => {
  assert.equal(titles({ words: [['верея'], ['кисело', 'мляко']] }, [p('Верея прясно мляко 1 л', 1, 6), p('Верея Кисело мляко 2% 400 г', 2, 7)])[0], 'Верея Кисело мляко 2% 400 г')
})

test('a plain product becomes a real one only for its size or price', () => {
  const milk = [p('Прясно мляко 2 л', 3, 6)]
  assert.equal(prefersReal(wish({ size: '2 л', amount: 2, unit: 'l' }), milk), false)
  assert.equal(prefersReal(wish({ size: '2 л', amount: 1, unit: 'pc' }), milk), true)
  assert.equal(prefersReal(wish({ size: '1 л' }), milk), false)
  assert.equal(prefersReal(wish({ cheapest: true }), milk), true)
  assert.equal(prefersReal(wish({ cheapest: true }), []), false)
})

test('the cheapest is by the kilogram, not by the package', () => {
  const words = [['сирене']]
  assert.equal(titles({ words, cheapest: true }, [p('Сирене 200 г', 2, 9), p('Сирене 400 г', 3, 9), p('Сирене / 9 кг', 11, 8)])[0], 'Сирене 400 г')
})

test('a plain product is not found inside another one', () => {
  assert.deepEqual(titles({ plain: 'Домати' }, [p('Доматено пюре', 1, 50), p('Домати на кг', 2, 50), p('Чипс домати', 1, 69)]), ['Домати на кг'])
})

test('packages are counted, loose goods are weighed', () => {
  const milk = p('Прясно мляко 3% 1 л', 1.7, 6)
  assert.deepEqual(amountFor(wish({ amount: 2, unit: 'l' }), milk, 'pc'), { amount: 2, unit: 'pc' })
  assert.deepEqual(amountFor(wish({ amount: 500, unit: 'g' }), p('Кафе 200 г', 4, 70), 'pc'), { amount: 3, unit: 'pc' })
  assert.deepEqual(amountFor(wish({ amount: 2, unit: 'l' }), basicProduct('Прясно мляко'), 'pc'), { amount: 2, unit: 'l' })
  assert.deepEqual(amountFor(wish({ amount: 300, unit: 'g' }), basicProduct('Кайма'), 'kg'), { amount: 300, unit: 'g' })
  assert.deepEqual(amountFor(wish({}), basicProduct('Яйца'), 'pc'), { amount: 10, unit: 'pc' })
  assert.deepEqual(amountFor(wish({ amount: -1 }), basicProduct('Домати'), 'kg'), { amount: 1, unit: 'kg' })
})

test('the same product from the same store is one row', () => {
  const row = (amount: number, unit: 'kg' | 'g' | 'pc', store: Chain | null = null) => ({ product: basicProduct('Домати'), amount, unit, store })
  assert.deepEqual(joinSame([row(1, 'kg'), row(500, 'g'), row(1, 'kg', 'lidl'), row(2, 'pc')]).map((r) => r.amount), [1.5, 1, 2])
})

test('speech becomes a small WAV file', () => {
  const view = new DataView(toWav(new Float32Array(48000).fill(0.5), 48000))
  assert.equal(view.byteLength, 44 + VOICE_RATE * 2)
  assert.equal(view.getUint32(24, true), VOICE_RATE)
  assert.equal(view.getInt16(44, true), 16383)
})
