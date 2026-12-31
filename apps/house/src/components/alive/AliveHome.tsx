'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { HomeSwitch } from '@/components/home/HomeSwitch'
import type { IconName } from '@/components/Icon'
import { daytime, headline, isFestive, litParts, seasonOf, yardOf, type Daytime } from '@/lib/alive'
import { longToday, todayIso } from '@/lib/dates'
import { HUES } from '@/lib/homeRules'
import { useHomes } from '@/lib/homes'
import { useStore } from '@/lib/store'
import type { Task } from '@/lib/types'
import type { SpotName, YardLook } from './scene'
import { Stage, type Pin } from './Stage'
import { ThingCard } from './ThingCard'

const DOORS = { pine: '#0f5c4c', honey: '#d99a1c', sky: '#2f6da3', coral: '#b93c29' }
const NEXT: Record<Daytime, Daytime> = { day: 'dusk', dusk: 'night', night: 'day' }
/** The top of the sky, for the bar of the phone. */
const SKY: Record<Daytime, string> = { day: '#3f97dd', dusk: '#2a3a80', night: '#071233' }
const PARTY = 12_000

/** The light outside, looked at every minute. */
function useDaytime() {
  const [now, setNow] = useState(() => daytime(new Date()))
  useEffect(() => {
    const look = () => setNow(daytime(new Date()))
    const timer = setInterval(look, 60_000)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', look)
    }
  }, [])
  return now
}

/** Начало as the living house: what is done today lights it up, and what needs something stands in the yard. `children` is the list under it. */
export function AliveHome({ now, ready, waiting, onTask, children }: { /** The tasks for today. */ now: Task[]; ready: number; waiting: number; onTask: (task: Task) => void; children: React.ReactNode }) {
  const { data } = useStore()
  const { home } = useHomes()
  const today = todayIso()
  const outside = useDaytime()
  /** Chosen with a tap on the moon or the sun, until the light outside changes. */
  const [chosen, setChosen] = useState<{ time: Daytime; at: Daytime } | null>(null)
  const [thing, setThing] = useState<SpotName | null>(null)
  const [cheer, setCheer] = useState<{ name: SpotName; n: number } | null>(null)
  const [party, setParty] = useState({ n: 0, on: false })
  const time = party.on ? 'night' : chosen?.at === outside ? chosen.time : outside

  const yard = useMemo(() => yardOf(data, now.filter((t) => !t.done_at), today), [data, now, today])
  const look = { season: seasonOf(today), festive: isFestive(today), door: home ? DOORS[home.hue] : HUES.pine.dot }
  const show: YardLook = { cars: yard.cars.map((c) => c.paint), pets: yard.pets.map(({ kind, coat }) => ({ kind, coat })), basket: yard.items > 0, parcels: !!yard.task, letter: !!yard.bills }
  const pins: Pin[] = [
    ...yard.cars.map((c, i): Pin => ({ name: `car${i as 0 | 1}`, label: c.name, icon: c.papers.length ? 'car' : undefined, late: !!c.papers[0] && c.papers[0].date <= today })),
    ...yard.pets.map((p, i): Pin => ({ name: `pet${i as 0 | 1}`, label: p.jobs.length ? `Грижи за ${p.name}` : `Погали ${p.name}`, icon: p.jobs.length ? 'paw' : undefined })),
    ...(yard.bills ? [{ name: 'mail', label: 'Сметки', icon: 'receipt' satisfies IconName } as Pin] : []),
    ...(yard.items ? [{ name: 'basket', label: 'Пазаруване', icon: 'basket' satisfies IconName } as Pin] : []),
    ...(yard.task ? [{ name: 'parcels', label: yard.task.title, icon: 'tasks' satisfies IconName } as Pin] : []),
  ]

  // Everything was just finished: fireworks at night, whatever the hour is.
  const [before, setBefore] = useState(waiting)
  if (before !== waiting) {
    setBefore(waiting)
    if (!waiting && ready && before) setParty((p) => ({ n: p.n + 1, on: true }))
  }
  useEffect(() => {
    if (!party.on) return
    window.scrollTo({ top: 0, behavior: 'smooth' })
    const timer = setTimeout(() => setParty((p) => ({ ...p, on: false })), PARTY)
    return () => clearTimeout(timer)
  }, [party.on])

  useEffect(() => {
    const root = document.documentElement
    const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const old = bar?.content
    root.dataset.alive = time
    if (bar) bar.content = SKY[time]
    return () => {
      delete root.dataset.alive
      if (bar && old) bar.content = old
    }
  }, [time])
  useEffect(() => {
    const root = document.documentElement
    if (!thing) return
    window.scrollTo({ top: 0, behavior: 'smooth' })
    root.dataset.thing = ''
    return () => void delete root.dataset.thing
  }, [thing])

  const greet = (name: SpotName) => setCheer((c) => ({ name, n: (c?.n ?? 0) + 1 }))
  const pick = (name: SpotName) => {
    const pet = name.startsWith('pet') && yard.pets[name === 'pet1' ? 1 : 0]
    if (name.startsWith('car') || pet) greet(name)
    if (!pet || pet.jobs.length) setThing(name)
  }
  const close = useCallback(() => setThing(null), [])
  // Someone else can finish it while its card is open.
  const gone = thing && !pins.some((p) => p.name === thing && (p.icon || p.name.startsWith('car')))
  if (gone) setThing(null)

  return (
    <main className="alive-page">
      <Stage look={look} yard={show} pins={pins} lit={litParts(ready, waiting)} daytime={time} focus={thing} party={party.n} cheer={cheer} onPick={pick} onOrb={() => setChosen({ time: NEXT[time], at: outside })} onOutside={close} />
      <header className="alive-top" data-time={time}>
        <div className="pointer-events-none min-w-0 flex-1">
          <p className="truncate text-[15px] font-extrabold">{home?.name}</p>
          <h1 aria-live="polite">{headline(ready, waiting, today)}</h1>
          <p className="mt-1 text-[15px] font-bold">{longToday(today)}</p>
        </div>
        <HomeSwitch />
      </header>
      <div className="alive-sheet" inert={!!thing}>{children}</div>
      {thing && !gone && <ThingCard key={thing} name={thing} yard={yard} onClose={close} onTask={(t) => { close(); onTask(t) }} onCheer={() => { greet(thing); setTimeout(close, 1200) }} />}
    </main>
  )
}
