import assert from 'node:assert/strict'
import test from 'node:test'
import { SUBS, addMonths, averageOf, bigMoney, billOf, changeIn, groupBills, isPartial, lastFull, missingIn, monthTitle, monthsOf, oneMonth, periodTitle, sumOf, wholeYear } from './bills.ts'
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

test('the missing bills are named, but not the ones that come now and then', () => {
  const rows = ['2026-10-01', '2026-11-01', '2026-12-01', '2027-01-01'].flatMap(full)
  rows.push(bill('Кафе', '2026-12-01', 5), bill('Ток', '2027-02-01', 10), bill('Вода', '2027-02-01', 10))
  assert.deepEqual(missingIn(rows, '2027-02-01', TODAY), ['Интернет', 'Телефон'])
  assert.deepEqual(missingIn(rows, '2027-01-01', TODAY), [])
  assert.deepEqual(missingIn(rows, '2027-04-01', TODAY), [])
})

test('a change says how much and because of what', () => {
  const rows = [...full('2027-01-01'), bill('Ток', '2027-02-01', 45), bill('Вода', '2027-02-01', 12)]
  assert.deepEqual(changeIn(rows, '2027-02-01'), { by: 17, most: 'Ток' })
  assert.deepEqual(changeIn([...rows, bill('Вода', '2027-03-01', 12)], '2027-03-01'), { by: -45, most: 'Ток' })
  assert.equal(changeIn(rows, '2027-01-01'), null)
})

test('a period has a name', () => {
  assert.equal(periodTitle(oneMonth('2026-10-01')), 'Октомври 2026')
  assert.equal(periodTitle(wholeYear('2026')), '2026 година')
  assert.equal(periodTitle({ from: '2026-06-01', to: '2026-10-01' }), 'юни – окт 2026')
  assert.equal(periodTitle({ from: '2025-06-01', to: '2026-10-01' }), 'юни 2025 – окт 2026')
})

test('big sums have a space', () => {
  assert.equal(bigMoney(1234.5), '1\u00a0234,50 €')
  assert.equal(bigMoney(12345.6, false), '12\u00a0346 €')
})
