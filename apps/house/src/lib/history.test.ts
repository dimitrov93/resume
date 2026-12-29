import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hasHistory, lineOf, priceOn, sellerOf, showDiff, spanOf, stepsOf, summaryOf, type PricePoint } from './history.ts'

const at = (day: string, price: number): PricePoint => ({ chain: 'lidl', day, price, promo: false })
const points = [at('2026-12-01', 2), at('2026-12-11', 1), at('2026-12-15', 3), at('2026-12-20', 1)]

test('a plain product has the history of the store product behind its price', () => {
  assert.deepEqual(sellerOf('Kaufland: Банани на кг'), { chain: 'kaufland', title: 'Банани на кг' })
  assert.deepEqual(sellerOf('dm: Сапун: лавандула'), { chain: 'dm', title: 'Сапун: лавандула' })
  assert.equal(sellerOf('Твоя цена'), null)
  assert.equal(sellerOf('Ориентировъчна: Билла'), null)
  assert.equal(hasHistory({ key: 'basic:банани', from: null }), false)
  assert.equal(hasHistory({ key: 'basic:банани', from: 'Lidl: Банани' }), true)
  assert.equal(hasHistory({ key: '66:milka' }), true)
})

test('a price stays until the next one', () => {
  assert.equal(priceOn(points, '2026-12-10').price, 2)
  assert.equal(priceOn(points, '2026-12-11').price, 1)
  assert.equal(priceOn(points, '2026-12-31').price, 1)
  assert.equal(priceOn(points, '2026-11-01').price, 2)
})

test('the lowest and the highest price come with the last day they started', () => {
  const { now, low, high, changes } = summaryOf(points)
  assert.deepEqual([now.price, low.day, high.day, changes], [1, '2026-12-20', '2026-12-15', 3])
})

test('the line goes in steps to today', () => {
  assert.equal(lineOf(stepsOf(points, '2026-12-31', 312, 72)), 'M6.0 36.0H106.0V66.0H146.0V6.0H196.0V66.0H306.0')
  // a price known since today is a flat line of a week
  assert.deepEqual(spanOf([at('2026-12-31', 5)], '2026-12-31'), { start: '2026-12-24', days: 7 })
  const [one] = stepsOf([at('2026-12-24', 5)], '2026-12-31', 312, 72)
  assert.deepEqual([one.from, one.to, one.y], [6, 306, 36])
})

test('the difference is never shown as nothing', () => {
  assert.deepEqual([showDiff(-0.254), showDiff(0.08), showDiff(0.001)], ['−25%', '+8%', '+1%'])
})
