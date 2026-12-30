import assert from 'node:assert/strict'
import { test } from 'node:test'
import { keyOf, tidy, unbreak } from '../../supabase/functions/sync-products/names.ts'
import { latin, rank, searchWords } from './catalog.ts'

test('makes Billa names readable', () => {
  assert.equal(tidy('1Л МАСЛИНОВО МАСЛО ПОМАС DEL ALMA', 'billa'), 'Маслиново масло помас Del Alma 1 л')
  assert.equal(tidy('СИМ 830ГР ХЛЯБ ДОБРУДЖА НАРЯЗАН', 'billa'), 'Хляб добруджа нарязан 830 г')
  assert.equal(tidy('269 ТЕЛЕШКИ ШОЛ', 'billa'), 'Телешки шол')
  assert.equal(tidy('СИРА 0.75Л ZAARA', 'billa'), 'Сира 0.75 л Zaara')
  assert.equal(tidy('Домати на кг', 'lidl'), 'Домати на кг')
  assert.equal(tidy('\u2800 Ягоди 250 г', 'lidl'), 'Ягоди 250 г')
})

test('finds the same product in different stores', () => {
  const key = (raw: string, chain: string, category: number) => keyOf(tidy(raw, chain), category)
  assert.equal(key('Natura ориз бисерен 1кг', 'kaufland', 35), key('1КГ ОРИЗ БИСЕРЕН NATURA', 'billa', 35))
  assert.equal(key('Балкан Кисело мляко 3,6% 400 гр', 'kaufland', 7), key('КИСЕЛО МЛЯКО БАЛКАН 3.6% 400Г', 'billa', 7))
  assert.notEqual(key('Саяна Кисело мляко 2% 400 г', 'kaufland', 7), key('КИСЕЛО МЛЯКО САЯНА 3,6% 400Г', 'billa', 7))
  assert.notEqual(key('Верея Краве сирене 400 г', 'kaufland', 9), key('КРАВЕ СИРЕНЕ ВЕРЕЯ 900ГР', 'billa', 9))
})

test('search ignores punctuation, reads Cyrillic brands and puts the best match first', () => {
  assert.deepEqual(searchWords(' Мляко, 3% (x) '), ['мляко'])
  assert.equal(latin('милка'), 'milka')
  const p = (title: string) => ({ key: title, title, chains: [], price: null, category: 1 })
  assert.deepEqual(rank([p('Бисквити с мляко'), p('Млякото'), p('Мляко Верея')], ['мляко']).map((x) => x.title), ['Мляко Верея', 'Бисквити с мляко', 'Млякото'])
})

test('keeps the size apart from the price per kilogram', () => {
  assert.equal(tidy('Ориз бисерен 1 кг', 'kaufland'), 'Ориз бисерен 1 кг')
  assert.equal(tidy('Домати кг', 'kaufland'), 'Домати на кг')
})

test('makes the names of the drugstores readable', () => {
  assert.equal(tidy('#SAFEGUARD САПУН CLASSIC PURE WHITE 90ГР', 'lilly'), 'Safeguard сапун Classic Pure White 90 г')
  assert.equal(tidy('H6400 HIPP БИО ПЮРЕ ДОМАТИ 220ГР', 'lilly'), 'Hipp био пюре домати 220 г')
  assert.equal(tidy('SANTE Ш-н за коса   DEEP 250ml', 'dm'), 'SANTE Шампоан за коса DEEP 250 мл')
  assert.equal(tidy('Balea Шампоан за коса п/в пърхот300ml', 'dm'), 'Balea Шампоан за коса п/в пърхот 300 мл')
  assert.equal(tidy('Zewa Тоалетна хартияUltra Smart,4пл.8бр.', 'dm'), 'Zewa Тоалетна хартия Ultra Smart, 4пл.8 бр')
  assert.equal(tidy('S&S тоал. х-я 3пл. 8бр.', 'dm'), 'S&S Тоалетна хартия 3пл. 8 бр')
})

test('a word that Lilly broke in two is whole again, and two words stay two', () => {
  const names = ['HIPP БИО ПЮРЕ ТИКВА ЗЕЛЕН ЧУЦИ 190ГР', 'HIPP ПЮРЕ ЗЕЛЕНЧУЦИ 190ГР', 'COLGATE MAX WHITE ONE ПАС ЗА ЗЪБИ', 'ELMEX SENSITIVE NEW ПАСТА ЗА ЗЪБИ 75МЛ']
  assert.deepEqual(unbreak(names), ['HIPP БИО ПЮРЕ ТИКВА ЗЕЛЕНЧУЦИ 190ГР', ...names.slice(1)])
})
