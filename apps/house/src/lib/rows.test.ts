import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyOps, type Data, type Op } from './rows.ts'

test('changes show at once and stay the same when the database already has them', () => {
  const data = { shopping: [{ id: 'a', amount: 1 }, { id: 'b', amount: 1 }], tasks: [] } as unknown as Data
  const ops = [
    { n: 1, table: 'shopping', id: 'c', kind: 'add', row: { amount: 1 } },
    { n: 2, table: 'shopping', id: 'c', kind: 'edit', row: { amount: 3 } },
    { n: 3, table: 'shopping', id: 'a', kind: 'remove', row: {} },
  ] as Op[]
  const want = [{ id: 'b', amount: 1 }, { id: 'c', amount: 3 }]
  const once = applyOps(data, ops)
  assert.deepEqual(once.shopping, want)
  assert.deepEqual(applyOps(once, ops).shopping, want)
  assert.equal(data.shopping.length, 2)
})
