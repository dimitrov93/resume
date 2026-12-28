import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readLito, type LitoProduct } from '../../supabase/functions/sync-products/lito.ts'
import { groupOf, onlyStoreFor, unitOf } from './catalog.ts'

const product = (id: number, name: string, price: string, shelves: number[], o: Partial<LitoProduct> = {}): LitoProduct => ({ id, name, prices: { price, regular_price: price, currency_minor_unit: 2 }, categories: shelves.map((c) => ({ id: c })), is_in_stock: true, ...o })
const shelf = (p: LitoProduct) => { const [{ title, key, category, price }] = readLito([p]); return groupOf({ title, key, category, price, chains: ['lito'] })?.id }

test('every product of Лито goes to its shelf', () => {
  assert.equal(shelf(product(1, 'Парти шапка', '15', [36, 25])), 'party')
  assert.equal(shelf(product(2, 'Пиратки с фитил', '600', [9])), 'party')
  assert.equal(shelf(product(3, 'Люлка плюшена Cookie', '7500', [68, 94, 8, 58])), 'baby')
  assert.equal(shelf(product(4, 'Раница Crew', '5250', [95, 97])), 'school')
  assert.equal(shelf(product(5, 'Творчески комплект раница', '2147', [46, 47, 95, 8])), 'toys')
  assert.equal(shelf(product(6, 'Детска триколка Orion', '11248', [])), 'toys')
})

test('names, prices and promotions are read from the shop page', () => {
  const [one] = readLito([product(7, 'Балони &#8211; латекс &amp; фолио', '550', [36], { prices: { price: '550', regular_price: '700', currency_minor_unit: 2 } })])
  assert.deepEqual([one.title, one.price, one.promo], ['Балони – латекс & фолио', 7, 5.5])
  assert.deepEqual(readLito([product(8, 'Без цена', '0', [8]), product(9, 'Изчерпан', '100', [8], { is_in_stock: false })]), [])
  assert.deepEqual(readLito([product(12, 'Pаница Hape-Розово', '100', [97])]).map((p) => p.title), ['Раница Hape-Розово'])
  const [a, b] = readLito([product(10, 'Фолиев балон', '205', [36]), product(11, 'Фолиев балон', '128', [36])])
  assert.equal(a.key, b.key)
  assert.equal(unitOf({ title: 'Количка до 25 кг', category: 304 }), 'pc')
})

test('a shelf with one store has nothing to choose', () => {
  assert.equal(onlyStoreFor('toys'), 'lito')
  assert.equal(onlyStoreFor('pharmacy'), 'pharmacy')
  assert.equal(onlyStoreFor('baby'), null)
  assert.equal(onlyStoreFor(null), null)
})
