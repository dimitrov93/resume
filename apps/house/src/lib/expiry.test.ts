import assert from 'node:assert/strict'
import test from 'node:test'
import { DEFAULT_RULE, carRule, commonRule, ringDays, ruleWords } from './expiry.ts'
import type { ReminderRule } from './types.ts'

const all: ReminderRule = { id: '1', car_id: null, what: 'all', days: [60, 30, 3], hour: 8, again: false, member: null }
const own: ReminderRule = { id: '2', car_id: 'a', what: 'insurance_due', days: [14], hour: 18, again: true, member: 'u' }

test('a paper has its own rule or the common one', () => {
  assert.equal(commonRule([]), DEFAULT_RULE)
  assert.equal(carRule([all, own], 'a', 'insurance_due').own, own)
  assert.equal(carRule([all, own], 'b', 'insurance_due').rule.hour, 8)
  // The common rule does not speak of a vignette a month before its end; one of its own may.
  assert.deepEqual(carRule([all], 'a', 'vignette_due').rule.days, [3])
  assert.deepEqual(carRule([{ ...all, car_id: 'a', what: 'vignette_due' }], 'a', 'vignette_due').rule.days, [60, 30, 3])
})

test('a rule reads as words and as days', () => {
  assert.equal(ruleWords([0, 1, 7, 30]), 'Месец, седмица и ден преди и в деня')
  assert.equal(ruleWords([14]), '2 седмици преди')
  assert.equal(ruleWords([0]), 'В деня')
  assert.equal(ruleWords([]), 'Без известия')
  assert.deepEqual(ringDays('2027-03-14', [0, 7, 30], '2027-02-20'), ['7 март', '14 март'])
})
