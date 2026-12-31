import { missingIn } from './bills.ts'
import { carDates } from './cars.ts'
import { addDays, daysUntil, todayIso } from './dates.ts'
import { petsToday, type PetJob } from './pets.ts'
import type { Data } from './rows.ts'
import type { Car, Coat, Paint, Pet, Task } from './types.ts'

/** The rules of the living house on Начало (`components/alive`): when it is dark, which season it is, and what of the household stands in the yard. */

export type Daytime = 'day' | 'dusk' | 'night'
export type Season = 'winter' | 'spring' | 'summer' | 'autumn'

const RAD = Math.PI / 180
/** The middle of Bulgaria. */
const [LAT, LON] = [42.7, 25]
/** Sunrise and sunset in minutes after midnight UTC, right to a few minutes. */
export function sunTimes(now: Date) {
  const n = Math.floor((now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 1)) / 864e5) + 1
  const tilt = -23.44 * Math.cos((RAD * 360 * (n + 10)) / 365)
  const b = (RAD * 360 * (n - 81)) / 364
  const noon = 720 - 4 * LON - (9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b))
  const half = 4 * (Math.acos((Math.sin(-0.83 * RAD) - Math.sin(LAT * RAD) * Math.sin(tilt * RAD)) / (Math.cos(LAT * RAD) * Math.cos(tilt * RAD))) / RAD)
  return { rise: noon - half, set: noon + half }
}
/** The light outside; dawn looks like dusk. */
export function daytime(now: Date): Daytime {
  const { rise, set } = sunTimes(now)
  const at = now.getUTCHours() * 60 + now.getUTCMinutes()
  if (at < rise - 35 || at > set + 35) return 'night'
  return at < rise + 35 || at > set - 45 ? 'dusk' : 'day'
}
const SEASONS: Season[] = ['winter', 'spring', 'summer', 'autumn']
export const seasonOf = (today: string) => SEASONS[Math.floor((Number(today.slice(5, 7)) % 12) / 3)]
/** From the first of December until after Ивановден. */
export const isFestive = (today: string) => today.slice(5) >= '12-01' || today.slice(5) <= '01-07'
export const isNewYear = (today: string) => ['12-31', '01-01'].includes(today.slice(5))

/** How many parts of the house light up one after the other. */
export const PARTS = 6
/** One window always shines; the rest comes with what is done today. */
export const litParts = (ready: number, waiting: number) => (waiting ? 1 + Math.floor((ready / (ready + waiting)) * (PARTS - 1)) : PARTS)
export function headline(ready: number, waiting: number, today: string) {
  if (waiting) return `Още ${waiting === 1 ? '1 нещо' : `${waiting} неща`} и цялата къща свети`
  if (isNewYear(today)) return ready ? 'Готово! Честита Нова година!' : 'Честита Нова година!'
  return ready ? 'Всичко е готово, къщата свети' : 'Днес няма нищо за вършене'
}

/** From how many days before a paper runs out its car has a sign. */
const SOON = 14
export type YardCar = { id: string; name: string; paint: Paint; papers: { name: string; date: string }[] }
export type YardPet = { id: string; name: string; kind: 'cat' | 'dog'; coat: Coat; jobs: PetJob[] }
export type Yard = { cars: YardCar[]; pets: YardPet[]; task: Task | null; items: number; bills: { month: string; names: string[] } | null }

const papersOf = (car: Car, today: string) =>
  carDates(car).flatMap(({ name, date }) => (date && daysUntil(date, today) <= SOON ? [{ name, date }] : [])).sort((a, b) => a.date.localeCompare(b.date))

/** The two places for a car and the two for a pet go first to those that need something. */
export function yardOf(data: Data, now: Task[], today = todayIso()): Yard {
  const first = <X>(all: X[], needs: (x: X) => string) => all.toSorted((a, b) => (needs(a) || '9').localeCompare(needs(b) || '9')).slice(0, 2)
  const cars = data.cars.map((c) => ({ id: c.id, name: c.name, paint: c.paint, papers: papersOf(c, today) }))
  const jobs = petsToday(data, today).open
  const isModel = (p: Pet): p is Pet & { kind: 'cat' | 'dog' } => p.kind === 'cat' || p.kind === 'dog'
  const pets = data.pets.filter(isModel).map((p) => ({ id: p.id, name: p.name, kind: p.kind, coat: p.coat, jobs: jobs.filter((j) => j.pet.id === p.id) }))
  // Until the 20th most bills of a month have not come yet.
  const month = `${(Number(today.slice(8)) >= 20 ? today : addDays(`${today.slice(0, 7)}-01`, -1)).slice(0, 7)}-01`
  const names = missingIn(data.bills, month, today)
  return {
    cars: first(cars, (c) => c.papers[0]?.date ?? ''),
    pets: first(pets, (p) => (p.jobs.length ? '1' : '')),
    task: now.toSorted((a, b) => (a.due ?? '').localeCompare(b.due ?? ''))[0] ?? null,
    items: data.shopping.filter((s) => !s.bought_at && !s.in_cart).length,
    bills: names.length ? { month, names } : null,
  }
}
