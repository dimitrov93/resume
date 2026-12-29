import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spell } from '../../supabase/functions/sync-products/bogat.ts'
import { keyOf, tidy } from '../../supabase/functions/sync-products/names.ts'
import { unitOfTitle } from './units.ts'

const read = (raw: string, category: number) => tidy(spell(raw, category), 'bogat')

test('makes the short names of Богат Беден readable', () => {
  assert.equal(read('Ш-Д МИЛКА 0.090 ЦЯЛ ЛЕШНИК', 69), 'Шоколад милка 90 г цял лешник')
  assert.equal(read('БОЧКО Ш-Н 0.400 ЛАЙКА/ЛИПА /7070/', 82), 'Бочко шампоан 400 мл лайка/липа')
  assert.equal(read('ПЗ АКВАФРЕШ 0.100 ТРОЙНА ЗАЩИТА СИНЯ /8062/', 81), 'Паста за зъби аквафреш 100 мл тройна защита синя')
  assert.equal(read('ЧВ МЕЗЕК МЕРЛО 0.750/4135/', 76), 'Червено вино мезек мерло 750 мл')
  assert.equal(read('ЧВ САЙКЪЛ РОЗЕ 0.750 /9451/', 76), 'Вино сайкъл розе 750 мл')
  assert.equal(read('ТХ МИЛДЕ 8-ЦА СПА /6393/', 85), 'Тоалетна хартия милде 8 бр спа')
  assert.equal(read('ЦИГАРИ КОРСЕТ BLACK PEARL СУПЕР СЛИМ SHP (6.30лв)', 78), 'Цигари корсет Black Pearl супер слим Shp')
  assert.equal(read('ФЕРМАТА ШПЕК 0.220+0.030 ВАКУУМ', 28), 'Фермата шпек 250 г')
  assert.equal(read('АРТЕ ЗЕЛЕН ГРАХ 0.400 КОНСЕРВА', 47), 'Арте зелен грах 400 г консерва')
  assert.equal(read('МИН. ВОДА ГБ 1.5 РОЗОВА', 73), 'Минерална вода горна баня 1.5 л розова')
  assert.equal(read('ВЕРЕЯ КИСЕЛО МЛЯКО 3.6%', 7), 'Верея кисело мляко 3.6%')
  assert.equal(read('КАЛИНА МАСЛИНИ ЗЕЛЕНИ С БАДЕМ 3.500', 62), 'Калина маслини зелени с бадем 3.5 кг')
})

test('what is sold by weight has its price for a kilogram', () => {
  const cheese = read('БОРОВИЦА ФЕРМЕРСКО КРАВЕ СИРЕНЕ пр 0.400 ВАКУУМ', 9)
  assert.equal(cheese, 'Боровица фермерско краве сирене ~400 г')
  assert.equal(unitOfTitle(cheese, 9), 'g')
  assert.equal(unitOfTitle(read('КИСЕЛОВО СИРЕНЕ 8КГ КУТИЯ', 8), 8), 'kg')
  assert.equal(read('КИСЕЛОВО КРАВЕ СИРЕНЕ КОФА', 8), 'Киселово краве сирене кофа на кг')
  assert.equal(unitOfTitle(read('ПОРТОКАЛИ ГЪРЦИЯ КЛ 2', 51), 51), 'kg')
})

test('the same product in another store has the same key', () => {
  assert.equal(keyOf(read('ВЕРЕЯ КРАВЕ СИРЕНЕ 0.400 ВАКУУМ', 9), 9), keyOf(tidy('Верея Краве сирене 400 г', 'kaufland'), 9))
  assert.equal(keyOf(read('ОЛИО КЛАС 1л', 42), 42), keyOf(tidy('1Л ОЛИО КЛАС', 'billa'), 42))
})
