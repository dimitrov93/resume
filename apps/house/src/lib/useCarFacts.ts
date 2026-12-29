'use client'

import { useEffect, useState } from 'react'
import { askAi } from './ai'
import { factsKey, type FactsReading } from './carFacts'
import { useStore } from './store'
import type { Car } from './types'

const tried = new Set<string>()

/** Asks for the technical data of a car once its model, engine and power are known, and again when they change. `ready` is false while the car is being changed. */
export function useCarFacts(car: Car, ready: boolean) {
  const { edit } = useStore()
  const [problem, setProblem] = useState<string | null>(null)
  const key = factsKey(car)
  const current = car.facts?.for === key ? car.facts : null
  const ask = async () => {
    if (!key) return
    setProblem(null)
    const body = new FormData()
    body.append('car', car.info)
    body.append('engine', car.engine)
    body.append('hp', String(car.power_hp))
    const reading = await askAi<FactsReading>('car-facts', body, 'Данните не се заредиха.')
    if (typeof reading === 'string') setProblem(reading)
    else if (!(await edit('cars', car.id, { facts: { ...reading, for: key } }))) setProblem('Данните не се записаха.')
  }
  useEffect(() => {
    if (!ready || !key || current || tried.has(car.id + key)) return
    tried.add(car.id + key)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clears the problem of the car before the change
    void ask()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only another model or engine starts it
  }, [car.id, key, current, ready])
  return { facts: current, problem, ask, possible: !!key }
}
