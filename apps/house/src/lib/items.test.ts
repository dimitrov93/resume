import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isMixed, storeOf } from './items.ts'

test('a list is for one store only when everything on it is', () => {
  assert.equal(storeOf([]), null)
  assert.equal(storeOf([{ store: 'lidl' }, { store: 'lidl' }]), 'lidl')
  assert.equal(storeOf([{ store: 'lidl' }, { store: 'billa' }]), null)
  assert.equal(storeOf([{ store: 'lidl' }, {}]), null)
  assert.ok(isMixed([{}, { store: 'lidl' }]) && !isMixed([{}, { store: null }]) && !isMixed([]))
})
