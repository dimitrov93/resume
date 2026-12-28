import assert from 'node:assert/strict'
import { test } from 'node:test'
import { daysUntil, doneLabel, dueLabel, inDays, isToday, nextTime, readDay } from './dates.ts'
import { guessAisle, guessList } from './guess.ts'

const today = '2026-12-27' // Sunday

test('reads the day out of the text', () => {
  assert.deepEqual(readDay('масло в сряда', today), { title: 'Масло', due: '2026-12-30' })
  assert.deepEqual(readDay('боклука във вторник', today), { title: 'Боклука', due: '2026-12-29' })
  assert.deepEqual(readDay('утре пране', today), { title: 'Пране', due: '2026-12-28' })
  assert.deepEqual(readDay('обяд в неделя', today), { title: 'Обяд', due: '2027-01-03' })
  assert.deepEqual(readDay('днешните сметки', today), { title: 'Днешните сметки' })
  assert.deepEqual(readDay('утре', today), { title: '', due: '2026-12-28' })
})

test('labels due dates', () => {
  assert.equal(dueLabel(null, today), 'Без дата')
  assert.equal(dueLabel('2026-12-27', today), 'Днес')
  assert.equal(dueLabel('2026-12-28', today), 'Утре')
  assert.equal(dueLabel('2026-12-29', today), 'Вторник, 29 дек')
  assert.equal(dueLabel('2026-12-25', today), '25 дек, закъсняла')
  assert.equal(dueLabel('2027-03-15', today), '15 март')
  assert.equal(dueLabel('2028-04-08', today), '8 апр 2028')
  assert.equal(inDays('2027-01-01', today), '5 дни')
  assert.equal(nextTime(new Date('2026-12-28T10:00:00').toISOString(), today), 'утре в 10:00')
  assert.equal(nextTime(new Date('2026-12-27T09:05:00').toISOString(), today), 'днес в 9:05')
  assert.equal(daysUntil('2027-03-29', '2027-03-27'), 2) // across the DST change
})

test('guesses where things go', () => {
  assert.equal(guessList('Смяна на масло'), 'cars')
  assert.equal(guessList('Кранът капе'), 'house')
  assert.equal(guessList('Пране на завесите'), 'home')
  assert.equal(guessAisle('Кисело мляко'), 'fridge')
  assert.equal(guessAisle('Домати'), 'produce')
  assert.equal(guessAisle('Подарък'), 'other')
})

test('done times use the local day, not the UTC one', () => {
  const at = new Date(2026, 11, 27, 0, 30).toISOString()
  assert.equal(isToday(at, today), true)
  assert.equal(doneLabel(at, today), 'Свършена в 0:30')
  assert.equal(doneLabel(new Date(2026, 11, 26, 20, 0).toISOString(), today), 'Свършена вчера')
})
