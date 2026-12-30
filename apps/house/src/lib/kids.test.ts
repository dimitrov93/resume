import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { kidReminderText } from '../../supabase/functions/remind-kids/text.ts'
import { VACCINES, clashOf, driveText, earlier, gearOf, happeningsOf, hm, inTime, isBaby, kidAge, kidsToday, measuresOf, mondayOf, nextOf, partNotes, readSize, vaccineTime, vaccinesOf, weekTitle } from './kids.ts'
import type { Kid, KidItem } from './types.ts'

const TODAY = '2026-12-30' // a Wednesday
const kid = (more: Partial<Kid> = {}): Kid => ({ id: 'a', name: 'Ели', born: '2021-06-14', place: '', cut: 'tails', hair: 'brown', skin: 'light', shirt: 'coral', blood: '', allergies: [], sizes: {}, bag: [], vaccines: {}, position: 0, ...more })
const item = (more: Partial<KidItem>): KidItem => ({ id: 'i', kid_id: 'a', kind: 'plan', title: 'Плуване', note: '', day: null, at: '17:30:00', until: null, days: [], hours: [], remind: null, who: 'me', done: false, data: {}, ...more })
const kids = [kid(), kid({ id: 'b', name: 'Никола' })]
const swim = item({ days: [2, 5], data: { activity: 'swim', ends: '18:15', back: 'mila', place: 'Басейна' } })
const english = item({ id: 'e', kid_id: 'b', title: 'Английски', at: '17:45:00', days: [2], data: { activity: 'lang', back: 'me' } })
const name = (who: string) => ({ me: 'ти', mila: 'Мила' })[who] ?? ''

test('hours and weeks are said in words', () => {
  assert.deepEqual([hm('08:05:00'), earlier('17:30', 20), earlier('00:10', 20)], ['8:05', '17:10', '23:50'])
  assert.equal(mondayOf(TODAY), '2026-12-28')
  assert.equal(mondayOf('2027-01-03'), '2026-12-28')
  assert.deepEqual([weekTitle('2026-12-28', TODAY), weekTitle('2027-01-04', TODAY)], ['Тази седмица', 'Следващата седмица'])
  assert.deepEqual([TODAY, '2026-12-31', '2027-01-05', '2027-04-01'].map((d) => inTime(d, TODAY)), ['днес', 'утре', 'след 6 дни', 'след 3 месеца'])
})

test('a day has its activities, visits and dates by the hour', () => {
  const visit = item({ id: 'v', kind: 'visit', title: 'Педиатър', day: TODAY, at: '10:00:00' })
  const rows = { kids, kid_items: [english, swim, visit, item({ id: 'old', kind: 'visit', day: TODAY, done: true })] }
  assert.deepEqual(happeningsOf(rows, TODAY).map((h) => h.item.id), ['v', 'i', 'e'])
  assert.deepEqual(happeningsOf(rows, TODAY, 'b').map((h) => h.item.id), ['e'])
  assert.equal(gearOf(rows, 'a', TODAY), 'swim')
  assert.equal(nextOf(rows, 'b', '2026-12-31')?.day, '2027-01-06')
})

test('one day can be changed and the other weeks stay', () => {
  const changed = { ...swim, data: { ...swim.data, changes: { [TODAY]: { who: 'mila' }, '2027-01-02': { off: true } } } }
  const rows = { kids, kid_items: [changed] }
  assert.equal(happeningsOf(rows, TODAY)[0].who, 'mila')
  assert.equal(happeningsOf(rows, '2027-01-02')[0].off, true)
  assert.equal(gearOf(rows, 'a', '2027-01-02'), undefined)
  assert.deepEqual([happeningsOf(rows, '2027-01-06')[0].who, happeningsOf(rows, '2027-01-06')[0].off], ['me', false])
})

test('one person cannot take two children at the same time', () => {
  const both = (a: KidItem, b: KidItem) => clashOf(happeningsOf({ kids, kid_items: [a, b] }, TODAY))?.map((h) => h.item.id)
  assert.deepEqual(both(swim, english), ['i', 'e'])
  assert.equal(both(swim, { ...english, who: 'mila' }), undefined)
  assert.equal(both(swim, { ...english, at: '18:30:00' }), undefined)
  // Together in the same place is one trip.
  assert.equal(both(swim, { ...swim, id: 'e', kid_id: 'b' }), undefined)
})

test('who takes the child is one short sentence', () => {
  const say = (who: string, back: string) => driveText({ item: swim, who, back }, name)
  assert.deepEqual([say('me', 'mila'), say('mila', 'me'), say('me', 'me'), say('mila', 'mila'), say('', ''), say('', 'mila'), say('gone', 'gone')], ['ти водиш, Мила взима', 'Мила води, ти взимаш', 'ти водиш и взимаш', 'Мила води и взима', '', 'Мила взима', ''])
})

test('the vaccines follow the birthday, and from six on the year', () => {
  const at = (key: string, born: string) => vaccineTime(born, VACCINES.find((v) => v.key === key)!, TODAY)
  assert.deepEqual(at('hexa1', '2026-11-15'), { state: 'later', text: 'след 16 дни' })
  assert.deepEqual(at('hexa1', '2026-10-20'), { state: 'now', text: 'време е' })
  assert.equal(at('hexa1', '2026-01-01').state, 'past')
  assert.deepEqual(at('tetra', '2020-12-31'), { state: 'now', text: 'тази година' })
  assert.deepEqual(at('tetra', '2021-06-14'), { state: 'later', text: 'през 2027' })
  assert.equal(at('tetra', '2019-06-14').state, 'past')
  const { given, ahead, missed } = vaccinesOf(kid({ vaccines: { hepb: '', bcg1: '2021-06-15' } }), TODAY)
  assert.deepEqual([given.length, ahead.length, missed.length], [2, 13, 8])
})

test('the reminders in the database use the same vaccines', () => {
  const sql = readFileSync(new URL('../../supabase/migrations/0035_kids.sql', import.meta.url), 'utf8')
  const there = [...sql.matchAll(/\('(\w+)', (\d+), '[^']+'\)/g)].map(([, key, months]) => `${key} ${months}`)
  assert.deepEqual(there, VACCINES.flatMap((v) => ('months' in v && v.months ? [`${v.key} ${v.months}`] : [])))
})

test('today has the medicines still to give and the fees to pay', () => {
  const syrup = item({ id: 'm', kind: 'course', at: null, day: '2026-12-28', until: '2027-01-03', hours: ['08:00:00', '20:00:00'] })
  const fee = item({ id: 'f', kind: 'fee', day: TODAY, data: { amount: 36 } })
  const rows = { kids, kid_items: [syrup, { ...syrup, id: 'over', until: '2026-12-29' }, fee, { ...fee, id: 'later', day: '2027-01-10' }], kid_doses: [{ id: 'd', item_id: 'm', day: TODAY, slot: 0, given_by: 'me', given_at: `${TODAY}T06:00:00Z` }] }
  const { open, fees, done } = kidsToday(rows, TODAY)
  assert.deepEqual([open.map((j) => `${j.course.id} ${j.slot}`), fees.map((f) => f.id), done], [['m 1'], ['f'], 1])
})

test('age, sizes and the notes of the parts', () => {
  assert.deepEqual([kidAge('2025-06-10', TODAY), kidAge('2021-06-14', TODAY), isBaby({ born: '2025-06-10' }, TODAY), isBaby({ born: null }, TODAY)], ['18 месеца', '5 години', true, false])
  assert.deepEqual([readSize('112,5', 230), readSize('19 кг', 250), readSize('0', 230), readSize('1125', 230), readSize('аз', 230)], [112.5, 19, null, null, null])
  const rows = [item({ kind: 'measure', day: '2026-11-30', data: { cm: 112, kg: null } }), item({ kind: 'measure', day: '2026-06-01', data: { cm: 109, kg: 18.5 } })]
  assert.deepEqual(measuresOf(rows, 'a', 'cm').map((m) => m.value), [109, 112])
  assert.equal(partNotes(kid(), rows, TODAY).rastezh, '112 см, 18,5 кг')
})

test('a reminder says whose it is and opens the right page', () => {
  assert.deepEqual(kidReminderText({ is: 'plan', key: 'k', kid: 'a', name: 'Ели', title: 'Плуване', at: '17:30', place: 'Басейна' }), { title: 'Ели: плуване в 17:30', body: 'Време е за тръгване. Басейна', url: '/dom/detsa?koe=a', tag: 'kid-k' })
  assert.equal(kidReminderText({ is: 'visit', key: 'k', kid: 'a', name: 'Ели', title: 'Педиатър', at: '10:00', tomorrow: true }).url, '/dom/detsa?koe=a&chast=lekar')
})
