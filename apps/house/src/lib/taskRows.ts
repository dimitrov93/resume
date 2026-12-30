import { CHAINS, GROUPS, isEverywhere, keyOfItem, type Chain } from './catalog.ts'
import { daysUntil, readDay, shortDate, weekday } from './dates.ts'
import type { Data } from './rows.ts'
import { cap, many } from './text.ts'
import type { Item, ShoppingItem, Task, TaskRow } from './types.ts'
import { isNamed, stemsOf, type Unit } from './units.ts'
import type { Wish } from './wish.ts'

/** What a row of a list keeps about its product. */
export type RowProduct = Omit<Item, 'id'> & { store?: Chain | null }
/** A row while a list is being written; not saved yet. */
export type DraftRow = Pick<TaskRow, 'id' | 'title' | 'done' | 'shopping_id' | 'product' | 'waiting'>
export type SeenRow = { row: TaskRow; done: boolean; /** The product as it is in Пазар now; undefined when it is bought or was taken out. */ item?: ShoppingItem }

export const rowCount = (n: number) => many(n, 'ред', 'реда')
export const rowsOf = (data: Pick<Data, 'task_rows'>, task: string) => data.task_rows.filter((r) => r.task_id === task)

/** The rows of a list. What is in Пазар decides whether a product is ticked, so both places always say the same. */
export const seenRows = (data: Pick<Data, 'task_rows' | 'shopping'>, task: string): SeenRow[] =>
  rowsOf(data, task).map((row) => {
    const item = row.shopping_id ? data.shopping.find((s) => s.id === row.shopping_id && !s.bought_at) : undefined
    return { row, item, done: item ? item.in_cart : row.done }
  })

/** The open list a product in Пазар is for. */
export const listFor = (data: Pick<Data, 'task_rows' | 'tasks'>, item: string): Task | undefined =>
  data.tasks.find((t) => !t.done_at && data.task_rows.some((r) => r.task_id === t.id && r.shopping_id === item))

export const textRow = (title: string): DraftRow => ({ id: crypto.randomUUID(), title: cap(title.trim().replace(/\s+/g, ' ')).slice(0, 200), done: false, shopping_id: null, product: null, waiting: false })
export const productOf = ({ name, qty, aisle, amount, unit, price, price_from, product_key, chains, store }: RowProduct): RowProduct => ({ name, qty, aisle, amount, unit, price, price_from: price_from ?? null, product_key, chains, store: store ?? null })
export const productRow = (product: RowProduct, there?: ShoppingItem): DraftRow => ({ ...textRow(product.name), title: product.name, shopping_id: there?.id ?? null, done: there?.in_cart ?? false, product: productOf(there ?? product) })

const sameKey = (a: RowProduct, b: RowProduct) => keyOfItem(a) === keyOfItem(b)
/** The same product that already waits in Пазар and is not taken yet, so that it is not bought twice. */
export const inPazar = (data: Pick<Data, 'shopping'>, product: RowProduct) => data.shopping.find((s) => !s.bought_at && !s.in_cart && sameKey(s, product))
export const hasProduct = (rows: DraftRow[], product: RowProduct) => rows.some((r) => r.product && sameKey(r.product, product))

/** The store whose logo stands next to a product. */
export const logoOf = (p: Pick<RowProduct, 'store' | 'chains'>): Chain | null => p.store ?? (p.chains.length === 1 && !isEverywhere(p.chains) ? (p.chains[0] as Chain) : null)

/** The name of a list that nobody named: "За утре". */
export function listName(due: string | null, today?: string) {
  if (!due) return 'Списък'
  const n = daysUntil(due, today)
  return `За ${n === 0 ? 'днес' : n === 1 ? 'утре' : n > 1 && n < 7 ? weekday(due) : shortDate(due, today)}`
}

/** What is being written in the sheet of a task. `line` is the last row, or the task itself while there are no others. */
export type Written = { /** A list, also when it has no rows yet. */ many: boolean; name: string; rows: DraftRow[]; line: string }
export const isList = (w: Pick<Written, 'many' | 'rows'>) => w.many || w.rows.length > 0

/** Rows are added or taken away. The first one makes a list: a new task goes on as a row in it, one that was saved gives it its name. */
export function withRows<W extends Written>(w: W, change: (rows: DraftRow[]) => DraftRow[], isNew: boolean): W {
  const rows = change(w.rows)
  if (isList(w)) return { ...w, rows }
  if (!rows.length) return w
  return isNew ? { ...w, rows, line: readDay(w.line).title } : { ...w, rows, many: true, name: w.line, line: '' }
}
/** The line goes up with the other rows and a new one begins. */
export function nextLine<W extends Written>(w: W, isNew: boolean): W {
  if (!isList(w) && !isNew) return { ...w, many: true, name: w.line, line: '' }
  const words = isList(w) ? w.line.trim() : readDay(w.line).title
  return words ? { ...w, rows: [...w.rows, textRow(words)], line: '' } : w
}
/** What will be saved: a list, or one task when there are no rows. Null when nothing is written. */
export function toSave(w: Written, isNew: boolean, due: string | null): { title: string; rows: DraftRow[] } | null {
  const name = w.name.trim()
  if (!isList(w)) {
    const title = isNew ? readDay(w.line).title : w.line.trim()
    return title ? { title, rows: [] } : null
  }
  // What is written and not added yet counts too.
  const rows = [...w.rows, ...(w.line.trim() ? [textRow(w.line)] : [])].filter((r) => r.title.trim()).map((r) => ({ ...r, title: r.title.trim() }))
  if (!rows.length) return name && !isNew ? { title: name, rows } : null
  if (isNew && !name && rows.length === 1 && !rows[0].product) return { title: rows[0].title, rows: [] }
  return { title: name || listName(due), rows }
}

/** "храна за кучето, крушки и банани" -> three things; one thing when there is no comma. */
export function thingsIn(text: string) {
  const parts = text.split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean)
  if (parts.length < 2) return parts
  return [...parts.slice(0, -1), ...parts.at(-1)!.replace(/^и\s+/i, '').split(/\s+и\s+/i)]
}

const SPOKEN: [RegExp, Chain][] = [
  [/^(кауфланд|kaufland)/i, 'kaufland'],
  [/^(лидл|lidl)/i, 'lidl'],
  [/^(билл?а|billa)/i, 'billa'],
  [/^богат/i, 'bogat'],
  [/^(лилл?и|lilly)/i, 'lilly'],
  [/^(дм|dm)$/i, 'dm'],
  [/^аптека/i, 'pharmacy'],
  [/^(лито|lito)$/i, 'lito'],
]
export const isChain = (id: unknown): id is Chain => typeof id === 'string' && id in CHAINS

/** What was written as a product to look for: "банани от кауфланд". */
export function wishFrom(text: string, more: { store?: Chain | null; amount?: number | null; unit?: Unit | null } = {}): Wish {
  const said = text.trim().replace(/\s+/g, ' ')
  const [, before, from] = said.match(/^(.+?)\s+от\s+(.+)$/i) ?? []
  const store = from ? SPOKEN.find(([name]) => name.test(from))?.[1] : undefined
  const name = store ? before : said
  const words = name.toLowerCase().split(/[^a-zа-я0-9]+/).filter((w) => w.length > 1)
  // Only the same number of words: "храна" is not "Храна за котки".
  const plain = GROUPS.flatMap((g) => g.basics).find((b) => b.split(' ').length === name.split(' ').length && isNamed(name, stemsOf(b)))
  return { name, plain: plain ?? null, words: words.map((w) => [w]), size: null, amount: more.amount ?? null, unit: more.unit ?? null, store: more.store ?? store ?? null, cheapest: false, aisle: 'other' }
}
