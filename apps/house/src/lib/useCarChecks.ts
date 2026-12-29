'use client'

import { useEffect, useState } from 'react'
import { findCarPhotos } from './carPhotos'
import { useStore } from './store'
import { supabase } from './supabase'
import type { Car } from './types'

const DAY = 20 * 36e5
/** What was already tried since the app was opened, so a failure is not repeated all the time. */
const tried = new Set<string>()

/** The vignette from the official check: once a day by itself, and when the person asks. `ready` is false while the car is being changed: the check reads the saved plate. */
export function useVignette(car: Car | undefined, ready: boolean) {
  const { say, refresh } = useStore()
  const [checking, setChecking] = useState<string | null>(null)
  const check = async (id: string, quiet = false) => {
    setChecking(id)
    const { error } = await supabase.functions.invoke('check-vignette', { body: { id } })
    if (!error) await refresh()
    else if (!quiet) say('Проверката на винетката не отговори. Опитай пак по-късно.')
    setChecking(null)
  }
  const { id, plate, vignette_checked_at: at } = car ?? {}
  useEffect(() => {
    if (!ready || !id || !plate || tried.has(id + plate) || (at && Date.now() - Date.parse(at) < DAY)) return
    tried.add(id + plate)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- shows that the check is running
    void check(id, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new car, plate or answer starts it
  }, [id, plate, at, ready])
  return { checking: checking !== null && checking === id, check: () => id && void check(id) }
}

/** Gives a car without a photo one of its model, different from those of the other cars. */
export function useFirstPhoto(car: Car | undefined) {
  const { data, edit } = useStore()
  const { id, info, photo } = car ?? {}
  useEffect(() => {
    if (!id || !info || photo || tried.has(id + info)) return
    tried.add(id + info)
    const taken = data.cars.map((c) => c.photo && 'url' in c.photo && c.photo.url)
    // Two new cars of one model look at the same time, so each takes the next photo.
    const turn = data.cars.filter((c) => c.info === info && !c.photo).findIndex((c) => c.id === id)
    void findCarPhotos(info).then((found) => {
      const free = found?.filter((p) => !taken.includes(p.url))[turn] ?? found?.[0]
      if (free) void edit('cars', id, { photo: free })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only another car or model starts it
  }, [id, info, photo])
}
