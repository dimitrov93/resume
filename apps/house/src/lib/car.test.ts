import assert from 'node:assert/strict'
import test from 'node:test'
import { readVignette } from '../../supabase/functions/check-vignette/vignette.ts'
import { reminderText } from '../../supabase/functions/remind-cars/text.ts'
import { toCarFields, type CarReading } from './carPaper.ts'
import { photoSearches, toPhotos } from './carPhotos.ts'
import { cleanPlate, isVin, showPlate } from './plate.ts'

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

const NOTHING: CarReading = { is_car_paper: true, make: null, model: null, first_registered: null, plate: null, vin: null, engine_cc: null, power_kw: null, fuel: null, paint: null, insurance_until: null, inspection_until: null }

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

test('a reminder says what runs out, when and for which car', () => {
  const push = reminderText({ id: 'x', name: 'Кола', plate: '', what: 'insurance', due: '2027-01-05', days: 7 })
  assert.equal(push.title, 'Гражданската изтича след седмица')
  assert.equal(push.body, 'Кола, важи до 05.01.2027')
  assert.equal(push.url, '/dom/garazh?kola=x')
  assert.equal(reminderText({ id: 'x', name: 'Кола', plate: '', what: 'vignette', due: '2027-01-05', days: 0 }).title, 'Винетката изтича днес')
})
