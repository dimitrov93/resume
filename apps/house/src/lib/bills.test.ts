import assert from 'node:assert/strict'
import test from 'node:test'
import { SUBS, addMonths, averageOf, bigMoney, billOf, groupBills, isPartial, lastFull, monthTitle, monthsOf, oneMonth, periodTitle, stepPeriod, sumOf, wholeYear } from './bills.ts'
import type { Bill } from './types.ts'

const bill = (name: string, month: string, amount: number, subscription = false): Bill => ({ id: name + month, name, month, amount, subscription })
const TODAY = '2027-03-29'
const full = (month: string) => ['Ток', 'Вода', 'Интернет', 'Телефон'].map((name) => bill(name, month, 10))

test('months go over the year and have no holes', () => {
  assert.equal(addMonths('2026-12-01', 1), '2027-01-01')
  assert.equal(addMonths('2027-01-01', -1), '2026-12-01')
  assert.deepEqual(monthsOf([bill('Ток', '2026-12-01', 1)], '2027-02-10'), ['2026-12-01', '2027-01-01', '2027-02-01'])
  assert.equal(monthTitle('2026-10-01'), 'Октомври 2026')
})

test('subscriptions are one bill and the biggest is first', () => {
  const rows = [bill('Ток', TODAY, 20), bill('Филми', TODAY, 12.1, true), bill('Музика', TODAY, 12.2, true)]
  assert.deepEqual(groupBills(rows, billOf).map((g) => [g.name, g.sum]), [[SUBS, 24.3], ['Ток', 20]])
  assert.equal(sumOf([bill('а', TODAY, 0.1), bill('б', TODAY, 0.2)]), 0.3)
})

test('a month waiting for its bills is not the last full one', () => {
  const rows = [...full('2027-01-01'), bill('Интернет', '2027-02-01', 10)]
  assert.equal(isPartial(rows, '2027-02-01', TODAY), true)
  assert.equal(isPartial(rows, '2027-01-01', TODAY), false)
  assert.equal(lastFull(rows, TODAY), '2027-01-01')
  // Still compared with January, not with the half empty February.
  assert.equal(isPartial([...rows, bill('Интернет', '2027-03-01', 10)], '2027-03-01', TODAY), true)
  assert.equal(lastFull([...rows, ...full('2027-02-01')], TODAY), '2027-02-01')
  assert.equal(averageOf(rows, (m) => isPartial(rows, m, TODAY)), 40)
  assert.equal(averageOf([]), null)
  assert.equal(lastFull([], TODAY), '2027-03-01')
})

test('a period has a name, and months and years have neighbours', () => {
  const months = ['2026-11-01', '2026-12-01', '2027-01-01']
  assert.equal(periodTitle(oneMonth('2026-10-01')), 'Октомври 2026')
  assert.equal(periodTitle(wholeYear('2026')), '2026 година')
  assert.equal(periodTitle({ from: '2026-06-01', to: '2026-10-01' }), 'юни – окт 2026')
  assert.equal(periodTitle({ from: '2025-06-01', to: '2026-10-01' }), 'юни 2025 – окт 2026')
  assert.deepEqual(stepPeriod(oneMonth('2026-12-01'), 1, months), oneMonth('2027-01-01'))
  assert.equal(stepPeriod(oneMonth('2027-01-01'), 1, months), null)
  assert.deepEqual(stepPeriod(wholeYear('2027'), -1, months), wholeYear('2026'))
  assert.equal(stepPeriod(wholeYear('2026'), -1, months), null)
  assert.equal(stepPeriod({ from: '2026-11-01', to: '2027-01-01' }, 1, months), null)
})

test('big sums have a space', () => {
  assert.equal(bigMoney(1234.5), '1\u00a0234,50 €')
  assert.equal(bigMoney(12345.6, false), '12\u00a0346 €')
})
