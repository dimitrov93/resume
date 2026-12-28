import assert from 'node:assert/strict'
import { test } from 'node:test'
import { draftTitle, listDrafts, type Draft } from './drafts.ts'
import { listToMake, nameFor } from './newList.ts'

test('a list that was asked for is made at once, unless it is there', () => {
  assert.equal(listToMake({ make: true, list: ' вила ' }, ['Пазар']), 'Вила')
  assert.equal(listToMake({ make: false, list: 'Нова година' }, ['Пазар']), 'Нова година')
  assert.equal(listToMake({ make: true, list: 'вила' }, ['Пазар', 'Вила']), null)
  assert.equal(listToMake({ make: false, list: null }, ['Пазар']), null)
  assert.match(listToMake({ make: true, list: null }, ['Пазар'])!, /^Списък \d/)
  assert.equal(nameFor(null, '2026-12-28'), 'Списък 28 дек')
})

test('drafts are kept for each person, a changed one in its place', () => {
  const saved = new Map<string, string>()
  Object.assign(globalThis, { window: {}, localStorage: { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => saved.set(k, v) } })
  const draft = (id: string, heard = ''): Draft => ({ id, heard, named: null, listId: null, picks: [{} as Draft['picks'][number]] })
  listDrafts.keep('a', draft('1'))
  listDrafts.keep('a', draft('2'))
  listDrafts.keep('a', draft('1', 'друго'))
  assert.deepEqual(listDrafts.of('b'), [])
  assert.deepEqual(listDrafts.of('a').map((d) => d.id + d.heard), ['2', '1друго'])
  listDrafts.drop('a', '2')
  assert.deepEqual(listDrafts.of('a').map((d) => d.id), ['1'])
  assert.equal(draftTitle({ named: null, picks: [{ product: { title: 'Хляб' } }, { product: { title: 'Сирене' } }] }), 'Хляб, Сирене')
})
