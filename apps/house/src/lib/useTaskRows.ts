'use client'

import { daysUntil } from './dates'
import { useStore } from './store'
import { inPazar, productOf, rowsOf, type DraftRow, type SeenRow } from './taskRows'
import { products } from './text'

/** Saves and ticks the rows of the tasks that are lists. */
export function useTaskRows() {
  const { data, add, addMany, edit, editMany, removeMany, setDone, say } = useStore()

  /** Makes the rows of a saved task the same as `rows` and puts the new products in Пазар. `made` are the products that were not there before. */
  const saveRows = async (task: { id: string; due: string | null }, rows: DraftRow[]): Promise<{ ok: boolean; made: string[] }> => {
    const old = rowsOf(data, task.id)
    const saved: Promise<boolean>[] = []
    const gone = old.filter((o) => !rows.some((r) => r.id === o.id)).map((r) => r.id)
    if (gone.length) saved.push(removeMany('task_rows', gone))

    const soon = !task.due || daysUntil(task.due) <= 1
    const buy: (Record<string, unknown> & { id: string })[] = []
    const full = rows.map((row, position) => {
      const { id, title, product, done } = row
      const isNew = !old.some((o) => o.id === id)
      let { shopping_id, waiting } = row
      const there = shopping_id ? data.shopping.find((s) => s.id === shopping_id) : product && isNew && !done ? inPazar(data, product) : undefined
      if (there) {
        shopping_id = there.id
        if (row.shopping_id && product && (there.amount !== product.amount || there.unit !== product.unit)) saved.push(edit('shopping', there.id, { amount: product.amount, unit: product.unit, price: product.price, price_from: product.price_from ?? null }))
      } else if (product && !done && ((isNew && !shopping_id) || (waiting && soon))) {
        shopping_id = crypto.randomUUID()
        waiting = false
        buy.push({ ...productOf(product), id: shopping_id, list_id: null })
      }
      return { id, task_id: task.id, title, position, done: there ? there.in_cart : done, shopping_id, product: product && productOf(product), waiting }
    })
    // The rows point to the products, so those go first.
    if (buy.length && !(await addMany('shopping', buy))) return { ok: false, made: [] }
    const fresh = full.filter((r) => !old.some((o) => o.id === r.id))
    if (fresh.length) saved.push(addMany('task_rows', fresh))
    for (const row of full) {
      const was = old.find((o) => o.id === row.id)
      if (was && (was.position !== row.position || was.title !== row.title || was.shopping_id !== row.shopping_id || JSON.stringify(was.product && productOf(was.product)) !== JSON.stringify(row.product)))
        saved.push(edit('task_rows', row.id, { position: row.position, title: row.title, shopping_id: row.shopping_id, product: row.product, waiting: row.waiting }))
    }
    return { ok: (await Promise.all(saved)).every(Boolean), made: buy.map((b) => b.id) }
  }

  /** One more row in a list that is already saved. */
  const addRow = async (task: string, row: DraftRow) => {
    const { id, title, product } = row
    let { shopping_id } = row
    if (product && !shopping_id) {
      shopping_id = crypto.randomUUID()
      if (!(await add('shopping', { ...productOf(product), id: shopping_id, list_id: null }))) return
    }
    const position = Math.max(-1, ...rowsOf(data, task).map((r) => r.position)) + 1
    void add('task_rows', { id, task_id: task, title, position, done: false, shopping_id, product: product && productOf(product), waiting: false })
  }

  const put = async ({ row, item }: SeenRow, done: boolean) => {
    if (item) return void edit('shopping', item.id, { in_cart: done })
    if (done || !row.product || row.waiting) return void edit('task_rows', row.id, { done })
    // It was bought and is needed again: a new one goes in Пазар, the old one stays in the history.
    const id = crypto.randomUUID()
    if (await add('shopping', { ...productOf(row.product), id, list_id: null })) void edit('task_rows', row.id, { done: false, shopping_id: id })
  }
  /** Ticks a row, or takes the tick away. A product changes in Пазар too. */
  const tick = (seen: SeenRow, all: SeenRow[], title: string) => {
    const done = !seen.done
    void put(seen, done)
    const undo = () => void put({ ...seen, done }, !done)
    // The database finishes the task with its last row.
    if (done && all.every((r) => r.done || r.row.id === seen.row.id)) say(`Готово, „${title}“ е свършен!`, undo)
    else if (seen.item) say(done ? 'Отметнато и в Пазар' : 'Върнато и в Пазар', undo)
    else if (!done && seen.row.product && !seen.row.waiting) say('Пак е в Пазар')
  }
  const undoSave = (task: string, made: string[]) => {
    void removeMany('tasks', [task])
    if (made.length) void removeMany('shopping', made)
  }
  const inPazarNote = (made: string[]) => (made.length ? ` В Пазар: още ${products(made.length)}.` : '')
  return { saveRows, addRow, tick, undoSave, inPazarNote, finish: (task: string) => setDone(task, true), relink: (rows: string[], item: string) => editMany('task_rows', rows, { shopping_id: item }, item) }
}
