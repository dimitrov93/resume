import assert from 'node:assert/strict'
import test from 'node:test'
import { canReload } from './version.ts'

const calm = { sheet: false, typing: false }

test('a new version never interrupts work', () => {
  assert.ok(canReload('/dom/garazh', calm))
  assert.ok(!canReload('/dom/garazh', { ...calm, sheet: true }))
  assert.ok(!canReload('/pazar', { ...calm, typing: true }))
  assert.ok(!canReload('/pazar/belezhka', calm))
  assert.ok(!canReload('/zadachi/ai', calm))
})
