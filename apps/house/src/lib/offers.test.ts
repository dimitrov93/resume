import assert from 'node:assert/strict'
import { test } from 'node:test'
import { WEB, categoryOf, readKaufland, readLidl, titleOf } from '../../supabase/functions/sync-products/offers.ts'

test('store names become short and readable', () => {
  assert.equal(titleOf('РОДОПЕЯ Кашкавал\nот краве мляко', 'кг'), 'Родопея Кашкавал от краве мляко на кг')
  assert.equal(titleOf('Кроасан, различни видове', '80 г'), 'Кроасан 80 г')
  assert.equal(titleOf('Тиква белена 1кг бр', '1 кг в опаковка'), 'Тиква белена 1кг бр')
  assert.equal(titleOf('ALLINI Пенливо вино', '0.75 l/onakoвka'), 'Allini Пенливо вино 0,75 л')
  assert.equal(titleOf('Чери домати', 'за kg'), 'Чери домати на кг')
  assert.equal(titleOf('Пресни яйца', '30 бр./опаковка'), 'Пресни яйца 30 бр.')
})

test('a mixed section is split by the name', () => {
  assert.equal(categoryOf('Дрогерия, храна за домашни любимци', 'Whiskas храна за котки'), WEB.other)
  assert.equal(categoryOf('Дрогерия, храна за домашни любимци', 'Nivea Душ гел'), WEB.hygiene)
  assert.equal(categoryOf('Кафе, чай, захарни изделия, снакс', 'Lavazza Кафе на зърна'), WEB.coffee)
  assert.equal(categoryOf('Кафе, чай, захарни изделия, снакс', 'Milka Шоколад'), WEB.sweets)
  assert.equal(categoryOf('Домашни потреби', 'Тенджера'), null)
})

test('Kaufland offers are read from the page, without bundles', () => {
  const offer = (klNr: string, more: object) => ({ klNr, title: 'Мляко', dateFrom: '2026-12-21', dateTo: '2026-12-27', unit: '1 л', ...more })
  const cycles = [{ categories: [
    { main: true, displayName: 'Млечни продукти', offers: [offer('1', { formattedPrice: '0,99 €', formattedOldPrice: '1,49 €', subtitle: 'с "кавички" ]' }), offer('2', { detailTitle: 'ВЗЕМИ 1+1', formattedPrice: '2,00 €' }), offer('3', { loyaltyFormattedPrice: '0,79 €' })] },
    { main: false, displayName: 'Коледни оферти', offers: [offer('1', { formattedPrice: '0,99 €' })] },
  ] }]
  const found = readKaufland(`<script>window.SSR['x'] = {"props":{"offerData":{"cycles":${JSON.stringify(cycles)},"a":1}}}</script>`)
  assert.deepEqual(found.map((o) => [o.code, o.price, o.old, o.card, o.category]), [['1', 0.99, 1.49, null, WEB.dairy], ['3', null, null, 0.79, WEB.dairy]])
})

test('Lidl offers keep the article numbers and the days in Sofia', () => {
  const [o] = readLidl([{ gridbox: { data: { productId: 5, ians: ['80619'], fullTitle: 'Авокадо', storeStartDate: '1798408800', storeEndDate: '1799013599', price: { price: 2.49, oldPrice: 3.23, packaging: { text: '700 g/опаковка' } }, lidlPlus: [], keyfacts: { wonCategoryPrimary: 'Светове/Храна/Плодове и зеленчуци/Плодове' } } } }])
  assert.deepEqual(o, { code: 'web5', codes: ['80619'], title: 'Авокадо 700 г', category: WEB.fruit, price: 2.49, old: 3.23, card: null, starts: '2026-12-28', ends: '2027-01-03' })
})
