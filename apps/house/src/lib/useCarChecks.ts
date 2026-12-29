'use client'

import { useEffect, useState } from 'react'
import { needsPhoto, photoKey } from './carPhotos'
import { findCarPhotos } from './findPhotos'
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

/** Gives a car the nicest free photo of its model, different from those of the other cars, and another one when its model or colour changes. What a person chose stays. */
export function useFirstPhoto(car: Car | undefined, ready: boolean) {
  const { data, edit } = useStore()
  const { id, photo } = car ?? {}
  const key = car?.info ? photoKey(car) : null
  const picks = !!key && needsPhoto(car!)
  useEffect(() => {
    if (!ready || !id || !picks || tried.has(id + key)) return
    tried.add(id + key)
    const others = data.cars.filter((c) => c.id !== id)
    const taken = others.map((c) => c.photo && 'url' in c.photo && !needsPhoto(c) && c.photo.url)
    // Two cars of one model look at the same time, so each takes the next photo.
    const turn = data.cars.filter((c) => c.info === car!.info && needsPhoto(c)).findIndex((c) => c.id === id)
    void findCarPhotos(car!).then((found) => {
      // One that nobody has looked at is only better than none.
      if (!found || (!found.looked && photo)) return
      const best = found.photos.filter((p) => !taken.includes(p.url))[turn] ?? found.photos[0]
      if (best) void edit('cars', id, { photo: found.looked ? { ...best, for: key! } : best })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only another car, model or colour starts it
  }, [id, key, picks, ready])
}
