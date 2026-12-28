import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mostBought, type Bought } from './often.ts'

const row = (name: string, trip_id: string, product_key: string | null = null): Bought => ({ name, product_key, trip_id, aisle: 'other', chains: [] })

test('what was bought in most shoppings comes first, then everyday products', () => {
  const rows = [row('Ориз', 'a'), row('Ориз', 'b'), row('Милка', 'a', '66:milka'), row('Милка', 'b', '66:milka'), row('Милка', 'c', '66:milka'), row('Свещи', 'a'), row('Свещи', 'a')]
  const often = mostBought(rows)
  assert.deepEqual(often.slice(0, 3).map((o) => o.product.title), ['Милка', 'Ориз', 'Хляб'])
  assert.equal(often[0].product.category, 66)
  assert.equal(often.length, 8)
})
test('an everyday product that is bought often is there once', () => {
  assert.equal(mostBought([row('Хляб', 'a'), row('Хляб', 'b')]).filter((o) => o.product.title === 'Хляб').length, 1)
})
