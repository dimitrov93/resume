import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inPazar, listFor, listName, logoOf, productRow, seenRows, thingsIn, wishFrom, type RowProduct } from './taskRows.ts'
import type { ShoppingItem, Task, TaskRow } from './types.ts'

const bananas: RowProduct = { name: 'Банани', qty: '', aisle: 'produce', amount: 1, unit: 'kg', price: 1.39, product_key: 'basic:банани', chains: [], store: 'kaufland' }
const item = (more: Partial<ShoppingItem> = {}): ShoppingItem => ({ ...bananas, id: 's', in_cart: false, bought_at: null, list_id: null, trip_id: null, ...more })
const row = (more: Partial<TaskRow> = {}): TaskRow => ({ id: 'r', task_id: 't', title: 'Банани', position: 0, done: false, shopping_id: 's', product: bananas, waiting: false, ...more })

test('a product is ticked in the list exactly when it is taken in Пазар', () => {
  const seen = (r: Partial<TaskRow>, shopping: ShoppingItem[]) => seenRows({ task_rows: [row(r)], shopping }, 't')[0].done
  assert.equal(seen({}, [item({ in_cart: true })]), true)
  assert.equal(seen({ done: true }, [item()]), false)
  // Bought and gone from the open products, or never one: the row itself knows.
  assert.equal(seen({ done: true }, []), true)
  assert.equal(seen({ done: true, shopping_id: null }, [item()]), true)
})

test('a product that already waits in Пазар is not added again', () => {
  assert.equal(inPazar({ shopping: [item({ bought_at: 'x', id: 'old' }), item({ product_key: null })] }, bananas)?.id, 's')
  assert.equal(inPazar({ shopping: [item({ bought_at: 'x' })] }, bananas), undefined)
  const linked = productRow(bananas, item({ amount: 3 }))
  assert.deepEqual([linked.shopping_id, linked.product?.amount], ['s', 3])
})

test('the list a product is for', () => {
  const task = { id: 't', done_at: null } as Task
  assert.equal(listFor({ tasks: [task], task_rows: [row()] }, 's'), task)
  assert.equal(listFor({ tasks: [{ ...task, done_at: 'x' }], task_rows: [row()] }, 's'), undefined)
})

test('a text with commas is several things', () => {
  assert.deepEqual(thingsIn('храна за кучето, крушки и банани от кауфланд'), ['храна за кучето', 'крушки', 'банани от кауфланд'])
  assert.deepEqual(thingsIn('хляб, и мляко'), ['хляб', 'мляко'])
  assert.deepEqual(thingsIn('Почисти и подреди мазето'), ['Почисти и подреди мазето'])
})

test('a list without a name gets one from its day', () => {
  assert.equal(listName('2026-12-31', '2026-12-30'), 'За утре')
  assert.equal(listName('2027-01-02', '2026-12-30'), 'За събота')
  assert.equal(listName(null), 'Списък')
})

test('a store in the words is where to look', () => {
  const { name, plain, store } = wishFrom('банани от Кауфланд')
  assert.deepEqual([name, plain, store], ['банани', 'Банани', 'kaufland'])
  assert.deepEqual([wishFrom('подарък от мама').name, wishFrom('подарък от мама').store], ['подарък от мама', null])
  assert.equal(wishFrom('храна').plain, null)
  assert.equal(logoOf({ store: null, chains: ['lidl'] }), 'lidl')
})
