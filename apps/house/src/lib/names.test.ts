import assert from 'node:assert/strict'
import { test } from 'node:test'
import { keyOf, tidy } from '../../supabase/functions/sync-products/names.ts'
import { latin, rank, searchWords } from './catalog.ts'

test('makes Billa names readable', () => {
  assert.equal(tidy('1Л МАСЛИНОВО МАСЛО ПОМАС DEL ALMA', 'billa'), 'Маслиново масло помас Del Alma 1 л')
  assert.equal(tidy('СИМ 830ГР ХЛЯБ ДОБРУДЖА НАРЯЗАН', 'billa'), 'Хляб добруджа нарязан 830 г')
  assert.equal(tidy('269 ТЕЛЕШКИ ШОЛ', 'billa'), 'Телешки шол')
  assert.equal(tidy('СИРА 0.75Л ZAARA', 'billa'), 'Сира 0.75 л Zaara')
  assert.equal(tidy('Домати на кг', 'lidl'), 'Домати на кг')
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
