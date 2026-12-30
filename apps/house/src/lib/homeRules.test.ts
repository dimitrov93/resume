import assert from 'node:assert/strict'
import { test } from 'node:test'
import { forPhone } from '../../supabase/functions/_shared/phone.ts'
import { daysOfInvite, daysToRestore, pickHome, sameName, waysOut } from './homeRules.ts'
import { perHome, setOpenHome } from './home.ts'

const homes = [{ id: 'a', deleted_at: null }, { id: 'b', deleted_at: null }, { id: 'c', deleted_at: '2026-12-01T00:00:00Z' }]

test('the last household opens again, or the one of the notification', () => {
  assert.deepEqual(pickHome(homes, null, { id: 'b', name: 'Б' }), { id: 'b', lost: null })
  assert.deepEqual(pickHome(homes, 'a', { id: 'b', name: 'Б' }), { id: 'a', lost: null })
  assert.deepEqual(pickHome(homes, null, null), { id: null, lost: null })
})
test('a household of others never opens', () => {
  assert.deepEqual(pickHome(homes, 'x', { id: 'b', name: 'Б' }), { id: null, lost: null })
  assert.deepEqual(pickHome(homes, null, { id: 'x', name: 'Х' }), { id: null, lost: 'Х' })
  assert.deepEqual(pickHome(homes, null, { id: 'c', name: 'В' }), { id: null, lost: null })
})
test('who can leave', () => {
  assert.equal(waysOut([{ user_id: 'me', role: 'owner' }], 'me'), 'delete')
  assert.equal(waysOut([{ user_id: 'me', role: 'owner' }, { user_id: 'x', role: 'member' }], 'me'), 'heir')
  assert.equal(waysOut([{ user_id: 'me', role: 'owner' }, { user_id: 'x', role: 'owner' }], 'me'), 'leave')
  assert.equal(waysOut([{ user_id: 'me', role: 'member' }, { user_id: 'x', role: 'owner' }], 'me'), 'leave')
})
test('days that are left', () => {
  const now = Date.parse('2026-12-30T12:00:00Z')
  assert.equal(daysToRestore('2026-12-30T11:00:00Z', now), 30)
  assert.equal(daysToRestore('2026-11-30T13:00:00Z', now), 1)
  assert.equal(daysOfInvite('2027-01-06T11:00:00Z', now), 7)
})
test('the name to confirm a deletion', () => {
  assert.ok(sameName(' у дома ', 'У дома'))
  assert.ok(!sameName('', 'У дома'))
})
test('what is remembered for one household does not show in another', () => {
  const rows = perHome<string[]>([])
  setOpenHome('a')
  rows.keep('a', ['мляко'])
  assert.deepEqual(rows.get(), ['мляко'])
  setOpenHome('b')
  assert.deepEqual(rows.get(), [])
  setOpenHome('')
})
test('a notification opens its household and names it when there are several', () => {
  const push = { title: 'Боклук', body: 'Напомняне', url: '/zadachi?task=1', tag: 'task-1' }
  assert.equal(forPhone({ home: 'h' }, push).url, '/zadachi?task=1&dom=h')
  assert.equal(forPhone({ home: 'h' }, push).body, 'Напомняне')
  assert.deepEqual(forPhone({ home: 'h', home_name: 'Вилата' }, { ...push, url: '/' }), { title: 'Боклук', body: 'Вилата: Напомняне', url: '/?dom=h', tag: 'task-1-h' })
})
