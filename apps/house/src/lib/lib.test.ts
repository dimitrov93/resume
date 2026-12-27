import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addMonths, daysUntil, doneLabel, dueLabel, inDays, isToday, readDay } from './dates.ts'
import { guessAisle, guessList } from './guess.ts'
import { addRow, removeRow, setTaskDone, starter } from './local.ts'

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

test('adds months without spilling into the next one', () => {
  assert.equal(addMonths('2026-12-27', 6), '2027-06-27')
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28')
})

test('a repeating task creates the next one, and undo removes it', () => {
  const { data, id } = addRow(starter(), 'tasks', { title: 'Филтър', list: 'house', due: '2026-12-20', repeat: 'half' })
  const done = setTaskDone(data, id, true, today)
  assert.deepEqual(done.tasks.map((t) => [t.due, !!t.done_at, t.last_done]), [['2026-12-20', true, null], ['2027-06-27', false, today]])
  const undone = setTaskDone(done, id, false, today)
  assert.deepEqual(undone.tasks.map((t) => [t.due, !!t.done_at]), [['2026-12-20', false]])
})

test('removing a car removes its history', () => {
  const base = starter()
  const { data } = addRow(base, 'car_log', { car_id: base.cars[0].id, what: 'Масло' })
  assert.equal(removeRow(data, 'cars', base.cars[0].id).car_log.length, 0)
})

test('done times use the local day, not the UTC one', () => {
  const at = new Date(2026, 11, 27, 0, 30).toISOString()
  assert.equal(isToday(at, today), true)
  assert.equal(doneLabel(at, today), 'Свършена в 0:30')
  assert.equal(doneLabel(new Date(2026, 11, 26, 20, 0).toISOString(), today), 'Свършена вчера')
})
