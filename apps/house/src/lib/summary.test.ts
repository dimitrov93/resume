import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addChange, loadLine, placeLine, pushText, type PriceChange } from './summary.ts'

const change = (name: string, old: number | null, now: number): PriceChange => ({ name, unit: 'kg', old, new: now, from: 'Lidl: X', lists: 1, recipes: 0 })

test('the same change in more places is one change', () => {
  const all: PriceChange[] = []
  const c = { name: 'Банани', unit: 'g' as const, old: 1.89, new: 1.65, from: 'Kaufland: Банани на кг' }
  addChange(all, c, true)
  addChange(all, c, true)
  addChange(all, c, false)
  assert.equal(all.length, 1)
  assert.equal(placeLine(all[0]), 'от Kaufland, в 1 списък и 2 рецепти')
})

test('the notification starts with the biggest changes', () => {
  const { title, body } = pushText({ checked: 9, loads: [], changes: [change('А', 2, 2.1), change('Б', 1, 2), change('В', 1, 1.1), change('Г', 1, 1.2), change('Д', null, 1)] })
  assert.equal(title, '5 променени цени')
  assert.equal(body.split('\n')[0], 'Б 1,00 € → 2,00 €/кг')
  assert.match(body, /и още 1$/)
})

test('a quiet morning is reported too, with the stores that failed', () => {
  const loads = [{ chain: 'kaufland' as const, products: 10 }, { chain: 'kaufland' as const, offers: 5 }, { chain: 'lidl' as const, products: 3 }, { chain: 'bogat' as const, products: 1 }, { chain: 'lilly' as const, products: 1 }, { chain: 'dm' as const, products: 1 }, { chain: 'pharmacy' as const, products: 1 }, { chain: 'lito' as const, products: 1 }, { chain: 'billa' as const, error: 'no data' }]
  assert.equal(loadLine(loads), 'Обновени: Kaufland, Lidl, Богат Беден, Lilly, dm, Аптеки, Лито и 5 промоции. Без нови данни: Billa.')
  assert.deepEqual(pushText({ checked: 1, loads, changes: [] }), { title: 'Няма промяна в цените', body: 'Проверено: 1 продукт в списъците и рецептите. Без нови данни: Billa.' })
  assert.equal(loadLine([]), '')
})
