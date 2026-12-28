import assert from 'node:assert/strict'
import { test } from 'node:test'
import { boughtAt, gapOf, sameShopping, savedBefore, sumOf, toItems, toReceipt, type Reading } from './receipt.ts'
import { paidOr, readMoney } from './units.ts'

const today = '2026-12-28'
const reading: Reading = {
  is_receipt: true, store: 'Lidl', date: '2026-12-27', time: '18:42', currency: 'EUR', total: 6.02,
  items: [
    { name: 'кисело мляко 400 г', amount: 3, unit: 'pc', cost: 2, aisle: 'fridge' },
    { name: 'Домати', amount: 0.734, unit: 'kg', cost: 1.83, aisle: 'produce' },
    { name: 'Хляб', amount: 1, unit: 'pc', cost: 2.19, aisle: 'pantry' },
    { name: 'Отстъпка', amount: 1, unit: 'pc', cost: -0.5, aisle: 'other' },
  ],
}

test('a reading becomes a receipt', () => {
  const r = toReceipt(reading, today)
  assert.deepEqual(r.lines.map((l) => l.name), ['Кисело мляко 400 г', 'Домати', 'Хляб'])
  assert.deepEqual([r.date, r.time, r.dated], ['2026-12-27', '18:42', true])
  assert.equal(sumOf(r.lines), 6.02)
  assert.equal(gapOf(r.lines, r.total), 0)
  assert.equal(gapOf(r.lines, 5.52), 0.5)
  assert.equal(gapOf(r.lines, null), 0)
})

test('leva become euro', () => {
  const r = toReceipt({ ...reading, date: '2025-12-27', currency: 'BGN', total: 19.56, items: [{ ...reading.items[0], cost: 1.96 }] }, today)
  assert.equal(r.total, 10)
  assert.equal(r.lines[0].cost, 1)
  // Since 2026 only the total can be in leva.
  const now = toReceipt({ ...reading, currency: 'BGN', total: 11.77 }, today)
  assert.deepEqual([now.lines[0].cost, now.total], [2, 6.02])
})

test('a date that is missing, impossible or in the future is not used', () => {
  for (const date of [null, '2026-02-30', '27.12.2026', '2027-01-05']) {
    const r = toReceipt({ ...reading, date }, today)
    assert.deepEqual([r.date, r.time, r.dated], [today, '12:00', false])
  }
  assert.equal(toReceipt({ ...reading, time: '25:10' }, today).time, '12:00')
})

test('rows keep what was paid to the cent', () => {
  const items = toItems(toReceipt(reading, today), 'trip')
  assert.deepEqual(items.map((i) => i.price), [0.67, 2.49, 2.19])
  assert.deepEqual(items.map(paidOr), [2, 1.83, 2.19])
  assert.equal(items[0].price_from, 'касова бележка: Lidl')
  assert.ok(items[0].created_at < items[1].created_at)
})

test('finds the same shopping and the same receipt', () => {
  const r = toReceipt(reading, today)
  const trip = { id: '1', name: 'Пазар', finished_at: boughtAt(r), items: 3, total: 6.02, receipt: [] as string[] }
  assert.equal(sameShopping([trip, { ...trip, finished_at: '2026-12-20T10:00:00Z' }], r.date).length, 1)
  assert.equal(savedBefore([trip], r), false)
  assert.equal(savedBefore([{ ...trip, receipt: ['a'] }], r), true)
})

test('reads money', () => {
  assert.deepEqual(['0', '0,00', '1,5', '2.349', 'x', ''].map(readMoney), [0, 0, 1.5, 2.35, null, null])
})
