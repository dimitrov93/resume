import assert from 'node:assert/strict'
import { test } from 'node:test'
import { backFrom, swapped, visit, type Trail } from './trail.ts'

const walk = (...urls: string[]) => urls.reduce<Trail>(visit, [])

test('a list opened from Начало goes back to Начало', () => {
  assert.deepEqual(backFrom(walk('/', '/pazar?list=a&kosh=1'), '/pazar?list=a&kosh=1', '/pazar?list=a'), { to: '/', steps: 1 })
  assert.deepEqual(backFrom(walk('/', '/pazar?list=a'), '/pazar?list=a'), { to: '/', steps: 1 })
})

test('going between a list and its products does not pile up', () => {
  const trail = walk('/', '/pazar?list=a', '/pazar?list=a&kosh=1', '/pazar?list=a', '/pazar?list=a&kosh=1')
  assert.deepEqual(trail, ['/', '/pazar?list=a', '/pazar?list=a&kosh=1'])
})

test('another list or store is not a step', () => {
  assert.deepEqual(walk('/', '/pazar?list=a', '/pazar?list=b'), ['/', '/pazar?list=b'])
  const stores = walk('/pazar', '/pazar?magazin=lidl', '/pazar?magazin=billa')
  assert.deepEqual(backFrom(stores, '/pazar?magazin=billa', '/pazar'), { to: '/pazar', steps: 1 })
})

test('a page that is done gives its place', () => {
  assert.deepEqual(swapped(walk('/profil', '/pazar/ai'), '/pazar?kosh=1'), ['/profil', '/pazar?kosh=1'])
  assert.deepEqual(swapped(walk('/', '/pazar', '/pazar?kosh=1'), '/pazar'), ['/', '/pazar'])
})

test('a car opened from Начало goes back there, and the garage never goes back into a car', () => {
  assert.equal(backFrom(walk('/', '/dom/garazh?kola=1'), '/dom/garazh?kola=1', '/dom/garazh')?.to, '/')
  assert.deepEqual(backFrom(walk('/dom', '/dom/garazh', '/dom/garazh?kola=1'), '/dom/garazh?kola=1', '/dom'), { to: '/dom', steps: 2 })
})

test('a page opened first has nowhere to go back to', () => {
  assert.equal(backFrom(walk('/pazar'), '/pazar'), null)
  assert.equal(backFrom([], '/pazar'), null)
})
