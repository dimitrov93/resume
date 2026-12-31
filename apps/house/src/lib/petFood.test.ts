import assert from 'node:assert/strict'
import { test } from 'node:test'
import { foodFacts, lastedDays, perKilo, showDaily } from './petFood.ts'
import type { PetFood } from './types.ts'

const bought = (bought_on: string, price: number | null, kg: number | null = 15): PetFood => ({ id: bought_on, pet_id: 'p', name: 'Гранули', bought_on, kg, price })
const TODAY = '2026-12-31'

test('one purchase says only what it cost', () => {
  assert.deepEqual(foodFacts([bought('2026-12-20', 50)], TODAY), { lasts: null, ends: null, daily: null, kilo: 3.33, month: null, year: 50 })
  assert.deepEqual(foodFacts([], TODAY), { lasts: null, ends: null, daily: null, kilo: null, month: null, year: 0 })
})
test('the purchases say how long one lasts and what a month costs, without the one that is still eaten', () => {
  const facts = foodFacts([bought('2026-12-20', 90), bought('2026-11-20', 60), bought('2026-10-21', 60)], TODAY)
  assert.deepEqual(facts, { lasts: 30, ends: '2027-01-19', daily: 0.5, kilo: 4.67, month: 60.8, year: 210 })
})
test('two on one day are one purchase, and without a price the month is not known', () => {
  assert.equal(foodFacts([bought('2026-12-20', 5), bought('2026-12-20', 5), bought('2026-12-10', 5)], TODAY).lasts, 10)
  assert.equal(foodFacts([bought('2026-12-20', 5), bought('2026-11-10', null)], TODAY).month, null)
})
test('the year has only the last 365 days', () => {
  assert.equal(foodFacts([bought('2026-12-20', 50), bought('2025-12-20', 40)], TODAY).year, 50)
})
test('an old purchase does not change how long one lasts now', () => {
  assert.equal(foodFacts([bought('2026-12-20', 50), bought('2026-11-20', 50), bought('2024-06-11', 40)], TODAY).lasts, 30)
})
test('the price of a kilo', () => {
  assert.deepEqual([perKilo(15, 48.9), perKilo(null, 5), perKilo(2, null)], [3.26, null, null])
})
test('the food for a day needs the kilos of all that is eaten', () => {
  assert.equal(foodFacts([bought('2026-12-20', 5, null), bought('2026-11-20', 5, 9)], TODAY).daily, 0.3)
  assert.equal(foodFacts([bought('2026-12-20', 5), bought('2026-11-20', 5, null)], TODAY).daily, null)
  assert.deepEqual([showDaily(0.357), showDaily(0.012), showDaily(1.25)], ['360 г', '12 г', '1,3 кг'])
})
test('a purchase was enough until the next one, but not over a time without a record', () => {
  assert.deepEqual([...lastedDays([bought('2026-12-20', 5), bought('2026-11-20', 5), bought('2024-06-11', 5)])], [['2026-11-20', 30]])
})
