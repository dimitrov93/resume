import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inPazar, listFor, listName, logoOf, nextLine, productRow, seenRows, thingsIn, toSave, wishFrom, withRows, type RowProduct, type Written } from './taskRows.ts'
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

const written: Written = { many: false, name: '', rows: [], line: '' }
const saved = (w: Written, isNew = true) => {
  const what = toSave(w, isNew, null)
  return what && [what.title, what.rows.map((r) => r.title)]
}

test('a second row makes a list, one alone stays a task', () => {
  const one = nextLine({ ...written, line: 'утре звънни на майстора' }, true)
  assert.deepEqual([one.rows[0].title, one.line], ['Звънни на майстора', ''])
  assert.deepEqual(saved(one), ['Звънни на майстора', []])
  assert.deepEqual(saved({ ...one, line: 'банани' }), ['Списък', ['Звънни на майстора', 'Банани']])
  assert.deepEqual(saved({ ...written, line: 'масло в сряда' }), ['Масло', []])
  assert.equal(saved({ ...written, line: '  ' }), null)
  assert.equal(nextLine(written, true), written)
})

test('a product makes a list and what was written stays in it', () => {
  const list = withRows({ ...written, line: 'звънни' }, (old) => [...old, productRow(bananas)], true)
  assert.deepEqual(saved(list), ['Списък', ['Банани', 'Звънни']])
  assert.deepEqual(saved({ ...list, line: '' }), ['Списък', ['Банани']])
})

test('a saved task that becomes a list gives it its name, and a list without rows is a task again', () => {
  const list = nextLine({ ...written, line: 'Пикник' }, false)
  assert.deepEqual([list.name, list.line], ['Пикник', ''])
  assert.deepEqual(saved({ ...list, line: 'хляб' }, false), ['Пикник', ['Хляб']])
  assert.deepEqual(saved(list, false), ['Пикник', []])
  assert.deepEqual(saved({ ...written, line: 'масло в сряда' }, false), ['масло в сряда', []])
})
