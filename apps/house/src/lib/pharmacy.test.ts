import assert from 'node:assert/strict'
import { test } from 'node:test'
import { medicineTitle, readMedicines } from '../../supabase/functions/sync-products/pharmacy.ts'
import { GROUPS, PHARMACY, storesFor } from './catalog.ts'

test('pharmacies write one medicine in many ways and it gets one title', () => {
  for (const name of ['АНАЛГИН ТАБЛ 500МГ  Х 20', 'АНАЛГИН ТАБЛ. 500 мг. Х 20 бр. AK', 'АНАЛГИН ТАБЛ 500 МГ 20 БР', '*АНАЛГИН табл 500мг /20бр', 'АНАЛГИН тбл.500мг.х20  + OTC']) assert.equal(medicineTitle(name), 'Аналгин таблетки 500 мг 20 бр', name)
  assert.equal(medicineTitle('МУКОНАЗАЛ ПЛЮС шпрей /10мл'), medicineTitle('*МУКОНАЗАЛ  ПЛЮС СПРЕЙ 10 МЛ.'))
  assert.equal(medicineTitle('СПИРТ ЕТИЛОВ 70% 100МЛ КУПРО OTC +'), medicineTitle('ЕТИЛОВ СПИРТ 70% /100мл ХИМАКС'))
})

test('the strength of a syrup or a spray is not its size', () => {
  assert.equal(medicineTitle('НУРОФЕН СИРОП ЯГОДА 100МГ/5МЛ 100МЛ  + OTC'), 'Нурофен ягода сироп 100 мг/5 мл 100 мл')
  assert.equal(medicineTitle('ОЛИНТ ДУО СПРЕЙ 1 МГ/МЛ + 50 МГ/МЛ 10 МЛ'), 'Олинт дуо спрей 1/50 мг 10 мл')
  assert.equal(medicineTitle('ДИКЛАК ГЕЛ 12 ЧАСА 23.2 МГ/ГР  100 ГР'), 'Диклак 12 часа гел 23.2 мг 100 г')
  assert.equal(medicineTitle('АЦЦ СИРОП 20 МГ/ МЛ 100 МЛ'), 'Ацц сироп 20 мг 100 мл')
})

test('injections, vaccines and what is not a medicine stay out; the price is the middle one', () => {
  const row = (name: string, category: number, price: number | null) => ({ name, category, price })
  assert.equal(medicineTitle('ВОЛТАРЕН АМП 75МГ/3МЛ Х 5'), null)
  assert.deepEqual(readMedicines([
    [row('ТЕМПАЛГИН ТАБЛ. Х 20 - СОФАРМА', 87, 2.89), row('ВАКСИГРИП ТЕТРА', 93, 14)],
    [row('ТЕМПАЛГИН ТАБЛ Х 20 OTC +', 87, 2.66), row('ПЗ СЕНСОДИН 75 МЛ', 81, 8)],
    [row('ТЕМПАЛГИН ТАБЛ Х 20 СФ', 87, 9.99), row('ТЕМПАЛГИН ТАБЛ Х 20', 87, null)],
  ]), [{ title: 'Темпалгин таблетки 20 бр', category: 87, price: 2.89 }])
})

test('only the pharmacies have the shelf with medicines', () => {
  assert.deepEqual(storesFor(PHARMACY).map((s) => s.value), [null, 'pharmacy'])
  assert.ok(!storesFor('fruit').some((s) => s.value === 'pharmacy'))
  assert.ok(GROUPS.some((g) => g.id === PHARMACY))
})
