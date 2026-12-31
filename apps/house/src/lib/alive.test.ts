import assert from 'node:assert/strict'
import test from 'node:test'
import { daytime, headline, isFestive, litParts, seasonOf, sunTimes, yardOf } from './alive.ts'
import type { Data } from './rows.ts'

const TODAY = '2026-12-31'

test('the sun rises and sets as in the middle of Bulgaria', () => {
  // Kazanlak: 7:49 and 16:58 in the winter (UTC+2), 5:44 and 21:03 in the summer (UTC+3).
  const near = (minutes: number, hour: number, minute: number) => assert.ok(Math.abs(minutes - hour * 60 - minute) < 12, `${minutes}`)
  const winter = sunTimes(new Date('2026-12-31T10:00:00Z'))
  near(winter.rise, 5, 49)
  near(winter.set, 14, 55)
  const summer = sunTimes(new Date('2026-06-21T10:00:00Z'))
  near(summer.rise, 2, 44)
  near(summer.set, 18, 3)
})

test('day, dusk and night follow the clock', () => {
  const at = (iso: string) => daytime(new Date(iso))
  assert.deepEqual(['2026-12-31T05:50:00Z', '2026-12-31T10:00:00Z', '2026-12-31T15:00:00Z', '2026-12-31T17:00:00Z', '2026-06-21T17:00:00Z', '2026-06-21T22:30:00Z'].map(at), ['dusk', 'day', 'dusk', 'night', 'day', 'night'])
})

test('the season and the holidays', () => {
  assert.deepEqual(['2026-12-01', '2027-02-28', '2027-03-01', '2027-07-15', '2027-11-30'].map(seasonOf), ['winter', 'winter', 'spring', 'summer', 'autumn'])
  assert.deepEqual(['2026-11-30', '2026-12-01', '2027-01-07', '2027-01-08'].map(isFestive), [false, true, true, false])
})

test('every finished thing lights more of the house, and all of it shines at the end', () => {
  assert.deepEqual([[0, 5], [1, 4], [4, 1], [5, 0], [0, 0], [0, 30], [29, 1]].map(([ready, waiting]) => litParts(ready, waiting)), [1, 2, 5, 6, 6, 1, 5])
  assert.equal(headline(1, 1, TODAY), 'Още 1 нещо и цялата къща свети')
  assert.equal(headline(2, 0, TODAY), 'Готово! Честита Нова година!')
  assert.equal(headline(0, 0, '2027-03-02'), 'Днес няма нищо за вършене')
})

test('the yard has first what needs something', () => {
  const car = (id: string, insurance_due: string) => ({ id, name: id, paint: 'red', vignette_found: true, vignette_due: null, casco_due: null, inspection_due: null, papers: {}, insurance_due })
  const pet = (id: string, kind: string) => ({ id, name: id, kind, coat: 'grey' })
  const bill = (month: string) => ({ id: month, name: 'Ток', subscription: false, month, amount: 50 })
  const data = {
    cars: [car('a', '2027-06-01'), car('b', '2027-05-01'), car('c', '2026-12-29')],
    pets: [pet('рибка', 'fish'), pet('котка', 'cat'), pet('куче', 'dog')],
    pet_care: [{ id: 'x', pet_id: 'куче', kind: 'drops', due: TODAY }],
    pet_courses: [], pet_doses: [],
    shopping: [{ bought_at: null, in_cart: false }, { bought_at: null, in_cart: true }, { bought_at: TODAY, in_cart: false }],
    bills: ['2026-11-01', '2026-10-01', '2026-09-01', '2026-08-01'].map(bill),
  } as unknown as Data
  const yard = yardOf(data, [], TODAY)
  assert.deepEqual(yard.cars.map((c) => [c.id, c.papers.length]), [['c', 1], ['a', 0]])
  assert.deepEqual(yard.pets.map((p) => [p.id, p.jobs.length]), [['куче', 1], ['котка', 0]])
  assert.equal(yard.items, 1)
  assert.deepEqual(yard.bills, { month: '2026-12-01', names: ['Ток'] })
  // Before the 20th only the month before is waited for, and it is complete.
  assert.equal(yardOf({ ...data, bills: [bill('2026-11-01'), bill('2026-10-01'), bill('2026-09-01'), bill('2026-08-01')] } as Data, [], '2026-12-10').bills, null)
})
