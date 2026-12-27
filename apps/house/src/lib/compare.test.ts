import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareStores } from './compare.ts'

const item = (kaufland: number | null, lidl: number | null, billa: number | null, amount = 1) => ({ name: 'x', amount, unit: 'kg' as const, prices: { kaufland, lidl, billa } })

test('stores are compared only by the products that all of them have', () => {
  const { shared, stores } = compareStores([item(2, 1, 3, 2), item(1, 2, 1), item(5, null, null), item(null, null, null)])
  assert.equal(shared, 2)
  assert.deepEqual(stores, [{ chain: 'lidl', known: 2, total: 4 }, { chain: 'kaufland', known: 3, total: 5 }, { chain: 'billa', known: 2, total: 7 }])
})

test('a store without any price does not stop the comparison', () => {
  const { shared, stores } = compareStores([item(2, 1, null)])
  assert.equal(shared, 1)
  assert.equal(stores.at(-1)?.chain, 'billa')
  assert.equal(stores.at(-1)?.total, null)
})

test('one store alone is not a comparison', () => {
  assert.equal(compareStores([item(2, null, null)]).shared, 0)
})
