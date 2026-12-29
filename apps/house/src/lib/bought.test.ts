import assert from 'node:assert/strict'
import { test } from 'node:test'
import { boughtIn, chainOf, fromReceipts, type ReceiptRow } from './bought.ts'

const row = (name: string, shop: string, price: number | null, day: string): ReceiptRow => ({ name, product_key: null, unit: 'kg', aisle: 'produce', price, price_from: price === null ? null : `касова бележка: ${shop}`, bought_at: `${day}T10:00:00+00:00` })

test('knows the store however the receipt writes it', () => {
  assert.deepEqual(['Богат-Беден', 'БОГАТ БЕДЕН', 'ББ', 'Kaufland', 'Кауфланд София', 'LIDL', 'Била', 'dm', 'Лито'].map(chainOf), ['bogat', 'bogat', 'bogat', 'kaufland', 'kaufland', 'lidl', 'billa', 'dm', 'lito'])
  assert.deepEqual(['Магазин Пример', 'Admiral', 'Билана', ''].map(chainOf), [null, null, null, null])
})

test('keeps every product of a shop once, with the newest price', () => {
  const all = fromReceipts([row('Киви', 'Богат-Беден', 2.98, '2026-12-29'), row('Киви', 'Магазин Пример', 2.5, '2026-12-28'), row('Киви', 'Богат Беден', 3.2, '2026-12-20'), row('Без цена', 'Богат Беден', null, '2026-12-20')])
  assert.deepEqual(all.map((b) => [b.shop, b.price, b.day]), [['Богат Беден', 2.98, '2026-12-29'], ['Магазин Пример', 2.5, '2026-12-28']])
  assert.equal(boughtIn(all, 'bogat').length, 1)
  assert.equal(boughtIn(all, 'lidl').length, 0)
  assert.deepEqual(boughtIn(all, null, ['ки']).map((b) => b.price), [2.98])
  assert.equal(boughtIn(all, null, ['круши']).length, 0)
})
