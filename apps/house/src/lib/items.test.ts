import assert from 'node:assert/strict'
import { test } from 'node:test'
import { basketUrl, isMixed, storeOf, storeUrl } from './items.ts'

test('a list is for one store only when everything on it is', () => {
  assert.equal(storeOf([]), null)
  assert.equal(storeOf([{ store: 'lidl' }, { store: 'lidl' }]), 'lidl')
  assert.equal(storeOf([{ store: 'lidl' }, { store: 'billa' }]), null)
  assert.equal(storeOf([{ store: 'lidl' }, {}]), null)
  assert.ok(isMixed([{}, { store: 'lidl' }]) && !isMixed([{}, { store: null }]) && !isMixed([]))
})

test('the pages of a list keep the list', () => {
  assert.equal(storeUrl(null, 'billa'), '/pazar?magazin=billa')
  assert.equal(storeUrl('a', 'billa'), '/pazar?list=a&magazin=billa')
  assert.equal(basketUrl('a'), '/pazar?list=a&kosh=1')
})
