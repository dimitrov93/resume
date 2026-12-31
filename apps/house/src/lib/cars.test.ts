import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TALON } from './carPaper.ts'
import { carDates, leftWords } from './cars.ts'
import type { Car } from './types'

const car = { vignette_found: null, vignette_due: null, insurance_due: '2027-03-06', casco_due: null, inspection_due: null, papers: {} } as Car

test('how far a date is', () => {
  const words = (date: string) => leftWords(date, '2026-12-31')
  assert.equal(words('2027-01-05'), 'Още 5 дни')
  assert.equal(words('2027-01-01'), 'Изтича утре')
  assert.equal(words('2026-12-31'), 'Изтича днес')
  assert.equal(words('2026-12-30'), 'Изтече вчера')
  assert.equal(words('2026-12-20'), 'Изтече преди 11 дни')
})

test('a full insurance is listed when anything of it is known', () => {
  const has = (c: Car) => carDates(c).some((d) => d.key === 'casco_due')
  assert.equal(has(car), false)
  assert.equal(has({ ...car, casco_due: '2027-06-01' }), true)
  assert.equal(has({ ...car, papers: { casco_insurer: 'Пример' } }), true)
})

test('what is of an insurance is not between the rows of the registration certificate', () => {
  assert.deepEqual(TALON, ['first_registered', 'color', 'euro', 'seats', 'weight_kg', 'max_weight_kg', 'reg_number'])
})
