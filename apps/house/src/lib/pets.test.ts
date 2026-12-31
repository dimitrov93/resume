import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { petReminderText } from '../../supabase/functions/remind-pets/text.ts'
import { SCHEMA } from '../../supabase/functions/read-pet/prompt.ts'
import { foundCare, foundFacts, type PetReading } from './petPaper.ts'
import { COATS, PETS, aboutPet, addMonths, age, courseDay, dueTone, everyOptions, isRunning, notWritten, petsToday, readKilos, weightsOf, whenDue } from './pets.ts'
import type { Pet, PetCare, PetCourse, PetLog } from './types.ts'

const TODAY = '2026-12-30'
const pet: Pet = { id: 'p', name: 'Рони', kind: 'dog', coat: 'ginger', breed: '', born: null, chip: '', food: '', allergy: '', vet: '', vet_phone: '', photo: null, position: 0 }
const care = (more: Partial<PetCare>): PetCare => ({ id: 'c', pet_id: 'p', kind: 'drops', name: 'Капки', note: '', last_on: '2026-11-30', every_months: 1, due: TODAY, ...more })
const course: PetCourse = { id: 'm', pet_id: 'p', name: 'Капки за уши', dose: '', times: 2, starts_on: '2026-12-28', ends_on: '2027-01-03' }

test('the next day keeps to the end of a shorter month', () => {
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28')
  assert.equal(addMonths('2026-12-30', 1), '2027-01-30')
  assert.equal(addMonths('2026-12-01', 12), '2027-12-01')
  assert.equal(addMonths('2028-02-29', 12), '2029-02-28')
})

test('when something is needed is said in words', () => {
  assert.deepEqual(['2026-12-30', '2026-12-31', '2026-12-29', '2026-12-27', '2027-01-11', '2027-03-30'].map((d) => whenDue(d, TODAY)), ['днес', 'утре', 'от вчера', 'закъснява 3 дни', 'след 12 дни', 'след 3 месеца'])
  assert.deepEqual(['2026-12-29', TODAY, '2027-01-13', '2027-01-14'].map((d) => dueTone(d, TODAY)), ['late', 'soon', 'soon', 'ok'])
})

test('age in months and years', () => {
  assert.equal(age('2026-12-10', TODAY), 'под месец')
  assert.equal(age('2026-11-30', TODAY), '1 месец')
  assert.equal(age('2025-12-31', TODAY), '11 месеца')
  assert.equal(age('2023-04-30', TODAY), '3 години')
})

test('kilograms are read with a comma, a point and a unit', () => {
  assert.deepEqual(['24,6', '4.25 кг', '0,035', '3', '', '0', 'много', '1,2,3', '31 килограма', '300 г'].map(readKilos), [24.6, 4.25, 0.035, 3, null, null, null, null, 31, null])
})

test('two weighings on one day are one, the later', () => {
  const log = (happened_on: string, kg: number | null): PetLog => ({ id: '', pet_id: 'p', happened_on, what: '', kg, done_by: null })
  assert.deepEqual(weightsOf({ pet_care: [], pet_log: [log('2026-12-02', 5), log('2026-12-02', 4), log('2026-12-01', null), log('2026-11-01', 3)] }, 'p'), [{ day: '2026-11-01', kg: 3 }, { day: '2026-12-02', kg: 5 }])
})

test('today has what is due or late and every dose', () => {
  const dose = { id: 'd', course_id: 'm', day: TODAY, slot: 0, given_by: null, given_at: '' }
  const rows = { pets: [pet], pet_courses: [course], pet_doses: [dose, { ...dose, day: '2026-12-29', slot: 1 }], pet_care: [care({}), care({ id: 'late', due: '2026-12-01' }), care({ id: 'later', due: '2027-01-02' }), care({ id: 'given', last_on: TODAY, due: '2027-01-30' })] }
  const { open, done } = petsToday(rows, TODAY)
  assert.deepEqual(open.map((j) => ('care' in j ? j.care.id : j.slot)), ['c', 'late', 1])
  assert.equal(done, 2)
})

test('a medicine is given from its first to its last day', () => {
  assert.equal(courseDay(course, TODAY), 'ден 3 от 7')
  assert.deepEqual(['2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04'].map((d) => isRunning(course, d)), [false, true, true, false])
})

test('an unusual period is among the choices', () => {
  assert.deepEqual(everyOptions(2).map((o) => o.label), ['Не', 'Всеки месец', '2 месеца', '3 месеца', '6 месеца', 'Всяка година'])
  assert.equal(everyOptions(1).length, 5)
})

const reading: PetReading = {
  is_pet_paper: true, kind: 'dog', breed: 'смесена порода', born: '2023-04-30', chip: '100 000 000 123 456',
  given: [
    { what: 'rabies', product: 'A', on: '2025-02-05', until: '2026-02-05' },
    { what: 'rabies', product: 'B', on: '2026-02-05', until: '2029-02-05' },
    { what: 'other_vaccine', product: 'кашлица', on: '2026-03-01', until: null },
    { what: 'worms', product: null, on: '2026-02-30', until: null },
    { what: 'combined', product: null, on: '2027-05-01', until: null },
  ],
}
test('the passport gives the last of each vaccine, without days that can not be', () => {
  assert.deepEqual(foundCare(reading, TODAY), [
    { kind: 'vaccine', name: 'Ваксина бяс', note: 'B', last_on: '2026-02-05', every_months: 12, due: '2029-02-05' },
    { kind: 'vaccine', name: 'Кашлица', note: 'кашлица', last_on: '2026-03-01', every_months: 12, due: '2027-03-01' },
  ])
})
test('the passport does not change what a person wrote', () => {
  assert.deepEqual(foundFacts(reading, pet, TODAY), { chip: '100000000123456', born: '2023-04-30', breed: 'смесена порода' })
  assert.deepEqual(foundFacts({ ...reading, chip: '123' }, { ...pet, breed: 'пудел', born: '2022-01-01' }, TODAY), {})
  assert.deepEqual([...SCHEMA.required].sort(), Object.keys(reading).sort())
})

test('the notification says which pet and what', () => {
  assert.deepEqual(petReminderText({ id: 'c', pet: 'p', pet_name: 'Рони', name: 'Ваксина бяс', days: 7 }), { title: 'Рони: ваксина бяс', body: 'След седмица. Време е да запазиш час.', url: '/dom/lyubimtsi?koi=p', tag: 'pet-c' })
})

test('a pet that is not among the kinds is called what it is', () => {
  assert.equal(aboutPet({ ...pet, kind: 'other', breed: 'чинчила' }), 'Чинчила')
  assert.equal(aboutPet({ ...pet, kind: 'other' }), 'Друго')
  assert.equal(aboutPet({ ...pet, kind: 'parrot', breed: 'вълнист' }), 'Папагал, вълнист')
})

test('the database takes every kind and colour of a pet', () => {
  const sql = readFileSync(new URL('../../supabase/migrations/0034_more_pets.sql', import.meta.url), 'utf8')
  const allowed = (column: string) => [...sql.match(new RegExp(`${column} in \\(([^)]+)`))![1].matchAll(/\w+/g)].map(String).sort()
  assert.deepEqual(allowed('kind'), Object.keys(PETS).sort())
  assert.deepEqual(allowed('coat'), Object.keys(COATS).sort())
})

test('a pet with a passport is asked for what was never written', () => {
  assert.deepEqual(notWritten({ pet_care: [care({}), care({ pet_id: 'other', kind: 'pill' })] }, pet).map((c) => c.kind), ['vaccine', 'pill'])
  assert.deepEqual(notWritten({ pet_care: [] }, { id: 'p', kind: 'fish' }), [])
})
