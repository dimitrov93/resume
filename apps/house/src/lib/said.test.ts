import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tasksFrom, type HeardTasks } from './said.ts'

const now = new Date(2026, 11, 28, 17, 40)
const members = [{ user_id: 'a', name: 'Иван Иванов' }, { user_id: 'b', name: 'Мария Иванова' }]
const said = (task: Partial<HeardTasks['tasks'][number]>) => {
  const [first] = tasksFrom({ heard: '', tasks: [{ title: 'плати тока', due: null, remind: false, hours: [], who: 'me', list: 'home', repeat: null, note: '', ...task }] }, 'a', members, now)
  return first
}

test('a task gets only what was said', () => {
  const { id, ...task } = said({})
  assert.ok(id)
  assert.deepEqual(task, { title: 'Плати тока', due: null, assignee: 'a', list: 'home', repeat: null, remind: [], note: '', rows: [] })
  assert.equal(said({ title: '  ' }), undefined)
})

test('who it is for', () => {
  assert.equal(said({ who: 'together' }).assignee, null)
  assert.equal(said({ who: 'мария иванова' }).assignee, 'b')
  assert.equal(said({ who: 'Петър' }).assignee, 'a')
})

test('a reminder always has a day and an hour', () => {
  const when = (task: Parameters<typeof said>[0]) => [said(task).due, said(task).remind]
  assert.deepEqual(when({ remind: true }), ['2026-12-28', ['18:00']])
  assert.deepEqual(when({ remind: true, hours: ['20:00', '20:00', '25:00'] }), ['2026-12-28', ['20:00']])
  assert.deepEqual(when({ remind: true, hours: ['08:00'] }), ['2026-12-29', ['08:00']])
  assert.deepEqual(when({ remind: true, due: '2026-12-31' }), ['2026-12-31', ['09:00']])
})

test('impossible answers become usual ones', () => {
  assert.equal(said({ due: '2026-02-30' }).due, null)
  assert.equal(said({ due: '2026-12-01' }).due, '2026-12-28')
  assert.equal(said({ repeat: 'day' }).repeat, null)
  assert.equal(said({ repeat: 'month' }).due, '2026-12-28')
  assert.equal(said({ list: 'друго', title: 'смени гумите' }).list, 'cars')
})

test('a list has rows, and what is bought is looked for in the stores', () => {
  const { rows } = said({ title: 'за утре', rows: [
    { title: 'крушки за къщата', buy: false, store: null, amount: null, unit: null },
    { title: 'банани', buy: true, store: 'kaufland', amount: 2, unit: 'kg' },
    { title: 'мляко', buy: true, store: 'друг', amount: null, unit: 'кутия' },
    { title: ' ', buy: false, store: null, amount: null, unit: null },
  ] })
  assert.deepEqual(rows.map((r) => r.title), ['Крушки за къщата', 'Банани', 'Мляко'])
  assert.equal(rows[0].wish, undefined)
  assert.deepEqual([rows[1].wish?.plain, rows[1].wish?.store, rows[1].wish?.amount, rows[1].wish?.unit], ['Банани', 'kaufland', 2, 'kg'])
  assert.deepEqual([rows[2].wish?.store, rows[2].wish?.unit], [null, null])
})
