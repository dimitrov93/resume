import assert from 'node:assert/strict'
import test from 'node:test'
import { readVignette } from '../../supabase/functions/check-vignette/vignette.ts'
import { reminderText } from '../../supabase/functions/remind-cars/text.ts'
import { agreed, punched } from '../../supabase/functions/read-car/holes.ts'
import { holesDate, isRough, isSameThird, newFields, toCarFields, toPapers, type CarReading } from './carPaper.ts'
import { factGroups, factsKey } from './carFacts.ts'
import { vinFacts } from './vinFacts.ts'
import { inOrder, photoSearches, toPhotos } from './carPhotos.ts'
import { cleanPlate, isVin, showPlate } from './plate.ts'
import { knownCar, toVinCar, vinYear, wholeVin } from './vin.ts'

test('a plate is the same in Cyrillic and Latin', () => {
  assert.equal(cleanPlate(' св 0000 ав '), 'CB0000AB')
  assert.equal(showPlate('CB0000AB'), 'CB 0000 AB')
  assert.equal(showPlate('E0000BX'), 'E 0000 BX')
})

test('a VIN has 17 characters without I, O and Q', () => {
  assert.ok(isVin('WAUZZZ4G0CN000000'))
  assert.ok(!isVin('WAUZZZ4GOCN000000'))
  assert.ok(!isVin('WAUZZZ4G'))
})

const NOTHING: CarReading = { is_car_paper: true, make: null, model: null, first_registered: null, plate: null, vin: null, engine_cc: null, power_kw: null, fuel: null, paint: null, color: null, euro: null, seats: null, weight_kg: null, max_weight_kg: null, reg_number: null, has_insurance: false, insurance_until: null, insurance_holes: null, insurer: null, policy_number: null, sticker_number: null, casco_until: null, casco_insurer: null, casco_number: null, inspection_until: null, inspection_km: null }

test('the registration certificate fills the form', () => {
  assert.deepEqual(toCarFields({ ...NOTHING, make: 'Audi', model: 'A6', first_registered: '2012-05-10', plate: 'СВ0000АВ', vin: 'WAUZZZ4G0CN000000', engine_cc: 2967, power_kw: 180, fuel: 'diesel' }), {
    info: 'Audi A6, 2012', plate: 'CB0000AB', vin: 'WAUZZZ4G0CN000000', engine: '3.0 дизел', power_hp: '245',
  })
})

test('what was not read or is not possible leaves the form as it is', () => {
  assert.deepEqual(toCarFields({ ...NOTHING, vin: 'WAUZZZ', insurance_until: '2027-02-30', inspection_until: '2027-03-01' }), { inspection_due: '2027-03-01' })
})

test('the vignette is read from the official answer', () => {
  assert.deepEqual(readVignette({ ok: true, vignette: { validityDateToFormated: '2027-03-01 23:59:59' } }), { found: true, until: '2027-03-01' })
  // Midnight in Bulgaria is still the day before in UTC.
  assert.deepEqual(readVignette({ ok: true, vignette: { validityDateTo: '2027-02-28T22:30:00.000+00:00' } }), { found: true, until: '2027-03-01' })
  assert.deepEqual(readVignette({ ok: false, vignette: null, status: { message: 'public.ui.ok.noVignette' } }), { found: false })
})

test('an unclear answer is not taken for a missing vignette', () => {
  assert.equal(readVignette({ ok: false, vignette: null, status: { message: 'error' } }), null)
  assert.equal(readVignette({ ok: true, vignette: { until: 'soon' } }), null)
  assert.equal(readVignette(null), null)
})

test('photos are searched by model and year', () => {
  assert.deepEqual(photoSearches('Audi A6, 2012, quattro'), ['Audi A6 2012', 'Audi A6'])
  assert.deepEqual(photoSearches('Audi A6, 2012, C7'), ['Audi A6 C7', 'Audi A6 2012', 'Audi A6'])
  assert.deepEqual(photoSearches('Renault Clio, III'), ['Renault Clio III', 'Renault Clio'])
  assert.deepEqual(photoSearches(''), [])
})

test('only wide photos of whole cars stay, with their author', () => {
  const info = { thumburl: 'https://upload.wikimedia.org/a.jpg', width: 3000, height: 2000, descriptionurl: 'https://commons.wikimedia.org/a', extmetadata: { Artist: { value: '<a href="x">Ana &amp; Co</a>' }, LicenseShortName: { value: 'CC BY-SA 4.0' } } }
  assert.deepEqual(
    toPhotos([
      { index: 3, title: 'File:Audi A6 front.jpg', imageinfo: [info] },
      { index: 1, title: 'File:Audi A6 interior.jpg', imageinfo: [info] },
      { index: 2, title: 'File:Audi A6 tall.jpg', imageinfo: [{ ...info, height: 4000 }] },
    ]),
    [{ url: info.thumburl, page: info.descriptionurl, by: 'Ana & Co, CC BY-SA 4.0' }],
  )
})

test('a reminder says first which car, then what runs out and when', () => {
  const push = reminderText({ id: 'x', name: 'Кола', plate: 'CB0000AB', what: 'insurance', due: '2027-01-05', days: 7 })
  assert.equal(push.title, 'Кола: гражданската изтича след седмица')
  assert.equal(push.body, 'CB0000AB, важи до 05.01.2027')
  assert.equal(push.url, '/dom/garazh?kola=x')
  const late = reminderText({ id: 'x', name: 'Кола', plate: 'CB0000AB', what: 'vignette', due: '2027-01-05', days: -1 })
  assert.equal(late.title, 'Кола: винетката изтече вчера')
  assert.equal(late.body, 'CB0000AB. Нова ли е вече? Впиши датата или снимай документа.')
  const doc = reminderText({ id: 'd', name: 'Паспорт', plate: '', what: 'document', due: '2027-01-05', days: 60 })
  assert.deepEqual([doc.title, doc.body, doc.url], ['Паспорт: изтича след 2 месеца', 'Важи до 05.01.2027', '/dom'])
})

test('the year is read only from the makers that write it', () => {
  assert.equal(vinYear('WAUZZZ4G4CN000000', 2026), 2012)
  assert.equal(vinYear('WVWZZZ1KZ9W000000', 2026), 2009)
  assert.equal(vinYear('TMBZZZ1U0Y0000000', 2026), 2000)
  assert.equal(vinYear('WBA3D31060F000000', 2026), null)
})

test('a VIN gives the model, the year and the engines to choose from', () => {
  const engines = [{ name: '3.0 TDI', power_hp: 245 }, { name: '3.0 TDI', power_hp: 245 }, { name: '2.0 TDI', power_hp: 177 }]
  assert.deepEqual(toVinCar({ make: 'Audi', model: 'A6', generation: 'C7', engines }, 'WAUZZZ4G4CN000000'), { info: 'Audi A6, 2012, C7', engines: engines.slice(1) })
  assert.equal(toVinCar({ make: 'Renault', model: 'Clio', generation: 'Clio III', engines: [] }, 'VF1BZ0B0645000000')?.info, 'Renault Clio, III')
  assert.equal(toVinCar({ make: 'Audi', model: null, generation: null, engines: [] }, 'WAUZZZ4G4CN000000'), null)
  assert.equal(wholeVin('wauzzz4g4cn 000000'), 'WAUZZZ4G4CN000000')
  assert.equal(wholeVin('WAUZZZ4G4CN'), null)
})

test('the cars of Volkswagen Group are known from the VIN alone', () => {
  assert.deepEqual(knownCar('WAUZZZ4G4CN000000'), { make: 'Audi', model: 'A6', generation: 'C7' })
  assert.deepEqual(knownCar('WVWZZZAUZEW000000'), { make: 'Volkswagen', model: 'Golf 7', generation: null })
  assert.equal(knownCar('WAUZZZQQ4CN000000'), null)
  assert.equal(knownCar('WBA3D31060F000000'), null)
})

test('the order of the AI is followed, without wrong and repeated numbers', () => {
  assert.deepEqual(inOrder(['a', 'b', 'c'], [3, 1, 3, 9, 0]), ['c', 'a'])
})

test('technical data without a value, or with an impossible one, is not shown', () => {
  const nothing = { engine_code: null, cylinders: null, torque_nm: null, gearbox: null, drive: null, acceleration_s: null, top_speed_kmh: null, consumption_l: null, tank_l: null, oil_l: null, oil_spec: null, timing: null, tires: [], weight_kg: null, length_mm: null, trunk_l: null }
  assert.deepEqual(factGroups(nothing), [])
  assert.deepEqual(factGroups({ ...nothing, torque_nm: 580, oil_l: 640, length_mm: 4915 }), [
    { name: 'Двигател и каране', rows: [['Въртящ момент', '580 Нм']] },
    { name: 'Размери', rows: [['Дължина', '4,9 м']] },
  ])
  assert.equal(factsKey({ info: 'Audi A6', engine: '3.0 TDI', power_hp: null }), null)
})

test('the VIN itself says the maker, the model, the year, the plant and the serial number', () => {
  assert.deepEqual(vinFacts('WAUZZZ4G4CN000001'), [
    ['Производител', 'Audi, Германия'], ['Модел', 'A6 C7'], ['Код на модела', '4G'], ['Моделна година', '2012'], ['Завод', 'Некарсулм, Германия'], ['Сериен номер', '000001'],
  ])
  // Other makers write something else in these places.
  assert.deepEqual(vinFacts('VF1BZ0B064N000001'), [['Производител', 'Renault, Франция'], ['Сериен номер', '000001']])
  assert.deepEqual(vinFacts('WAUZZZ'), [])
})

test('the end of the insurance is read from the holes', () => {
  assert.deepEqual(holesDate({ year: 2027, month: 5, day: 14, decade: null }), { date: '2027-05-14', exact: true })
  assert.deepEqual(holesDate({ year: 27, month: 5, day: null, decade: 2 }), { date: '2027-05-11', exact: false })
  assert.equal(holesDate({ year: 2027, month: 2, day: 30, decade: null }), null)
  assert.equal(holesDate({ year: null, month: 5, day: 14, decade: null }), null)
  const sticker = { ...NOTHING, insurance_holes: { year: 2027, month: 5, day: null, decade: 1 } }
  assert.equal(toCarFields(sticker).insurance_due, '2027-05-01')
  assert.ok(isRough(sticker))
  assert.ok(!isRough({ ...sticker, insurance_until: '2027-05-09' }))
})

test('papers add only what is new and keep the names a person chose', () => {
  const old = { info: 'Audi A6, 2012, C7', plate: 'CB0000AB', vin: '', engine: '3.0 TDI', power_hp: '245', km: '180 000', insurance_due: '', casco_due: '', inspection_due: '' }
  assert.deepEqual(newFields(old, { info: 'Audi A6, 2011', plate: 'CB0000AB', engine: '3.0 дизел', power_hp: '245', km: '150000', insurance_due: '2027-05-14' }), { insurance_due: '2027-05-14' })
  assert.deepEqual(newFields({ ...old, info: '', engine: '' }, { info: 'Audi A6, 2011', km: '190000' }), { info: 'Audi A6, 2011', km: '190000' })
  assert.deepEqual(toPapers({ ...NOTHING, first_registered: '2011-05-10', seats: 5, insurer: ' ДЗИ ' }), { first_registered: '10.05.2011', seats: '5', insurer: 'ДЗИ' })
})

test('the holes are worked out from the edges of the slip', () => {
  const NONE = { year: null, month: null, day: null, decade: null }
  const days = (from: number, to: number, gone: number) => Array.from({ length: to - from + 1 }, (_, i) => (from + i === gone ? 'HOLE' : from + i)).join(' ')
  const slip = (years: string, months: string, day: number) => punched(`${days(1, 16, day)} ${years} ${months} XII XI X IX VIII VII ${days(17, 31, day)}`)
  const right = slip('30 HOLE 32', 'I II III IV HOLE VI', 14)
  assert.deepEqual(right, { year: 2031, month: 5, day: 14, decade: null })
  assert.equal(slip('HOLE 31 32', 'I II III IV HOLE VI', 14).year, 2030)
  assert.equal(slip('30 31 HOLE', 'I II III IV HOLE VI', 14).year, 2032)
  // The hole is on the wrong place, but the two years around it still tell the third.
  const shifted = slip('HOLE 30 32', 'I II III HOLE V VI', 14)
  assert.deepEqual(shifted, { year: 2031, month: 4, day: 14, decade: null })
  assert.deepEqual(punched('I II HOLE'), NONE)
  assert.deepEqual(punched('I II III IV HOLE VI 2030 HOLE 2032 XII XI X IX VIII VII 1 - 10 HOLE 21-31'), { year: 2031, month: 5, day: null, decade: 2 })
  // A copy that is wrong by a cell is outvoted; one copy alone is not enough.
  assert.deepEqual(agreed([shifted, slip('HOLE 29 30', 'I II III IV HOLE VI', 13), right]), right)
  assert.deepEqual(agreed([right]), NONE)
  assert.equal(agreed([right, shifted]).month, null)
})
test('the sticker keeps an exact day of the same third of the month', () => {
  assert.ok(isSameThird('2031-05-14', '2031-05-11'))
  assert.ok(isSameThird('2031-05-31', '2031-05-21'))
  assert.ok(!isSameThird('2031-05-21', '2031-05-11'))
  assert.ok(!isSameThird('2030-05-14', '2031-05-11'))
  assert.ok(!isSameThird('', '2031-05-11'))
})
