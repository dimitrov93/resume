import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanHours, hoursLabel, isPast, nextHour } from './remind.ts'

const now = new Date(2026, 11, 28, 13, 20)

test('hours are saved in order, once each', () => {
  assert.deepEqual(cleanHours(['18:00', '', '09:30:00', '18:00:00']), ['09:30', '18:00'])
  assert.equal(hoursLabel(['09:30:00', '18:00:00']), '9:30, 18:00')
})

test('knows which hours are over', () => {
  assert.equal(isPast('2026-12-28', '13:20', now), true)
  assert.equal(isPast('2026-12-28', '13:21', now), false)
  assert.equal(isPast('2026-12-29', '08:00', now), false)
  assert.equal(isPast('2026-12-27', '23:00', now), true)
})

test('offers an hour that is still ahead', () => {
  assert.equal(nextHour('2026-12-28', [], now), '14:00')
  assert.equal(nextHour('2026-12-29', [], now), '09:00')
  assert.equal(nextHour('2026-12-29', ['09:00'], now), '12:00')
  assert.equal(nextHour('2026-12-29', ['20:00'], now), '21:00')
  assert.equal(nextHour('2026-12-28', [], new Date(2026, 11, 28, 22, 5)), '23:00')
})
