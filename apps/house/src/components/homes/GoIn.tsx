'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { HUES, type HomeHue, type HomeKind } from '@/lib/homeRules'
import { Film } from './Film'
import { isStill } from './House3D'

export type Way = { id: string; name: string; kind: HomeKind; hue: HomeHue }
const LASTS = 2150
/** From the place of the house on the card to the middle of the screen. */
const TO_MIDDLE = 760
/** After the film the data is waited for on an empty screen this long. */
const EMPTY = 800
const LEAVES = 1000

const sheetsOf = ({ kind, hue }: { kind: HomeKind; hue: HomeHue }) => [1, 2].map((n) => `/3d/open-${kind}-${hue}-${n}.webp`)
/** Has the film of a house on the phone before it is needed; it is decoded only when it plays. */
export function fetchFilm(look: { kind: HomeKind; hue: HomeHue }) {
  if (isStill()) return
  for (const url of sheetsOf(look)) new Image().src = url
}

/**
 * From a card into the household: its house turns, opens, and the picture goes down to the rug, which has the colour of the app.
 * `onStart` opens the household, so its data loads under the film; after `onEnd` it may draw itself. This leaves once it is `ready`. A tap skips the film.
 */
export function GoIn({ way, ready, onStart, onEnd, onGone }: { way: Way; ready: boolean; onStart: () => void; onEnd: () => void; onGone: () => void }) {
  const cover = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState<'load' | 'film' | 'end' | 'late'>('load')
  const leave = step === 'late' || (step === 'end' && ready)

  const start = () => {
    // The house of the card is measured before the cards go away.
    const card = document.querySelector('[data-chosen] .homes-house')?.getBoundingClientRect()
    const x = card ? card.left + card.width / 2 - innerWidth / 2 : 0
    // An invitation that was just accepted has its card somewhere else.
    if (!card || Math.abs(x) > innerWidth / 2) scene.current!.animate([{ opacity: 0 }, { opacity: 1 }], 200)
    else {
      const y = card.top + card.height / 2 - innerHeight / 2
      scene.current!.animate([{ translate: `${x}px ${y}px`, scale: card.width / scene.current!.offsetWidth }, { translate: '0px 0px', scale: 1 }], { duration: TO_MIDDLE, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' })
    }
    // At once, not with the next render: the card's house must not be seen beside the first frame.
    cover.current!.style.background = HUES[way.hue].soft
    setStep('film')
    onStart()
  }
  const finish = () => {
    if (step === 'end') return
    if (step === 'load') onStart()
    setStep('end')
    onEnd()
  }
  useEffect(() => {
    if (step !== 'end') return
    const timer = setTimeout(() => setStep('late'), EMPTY)
    return () => clearTimeout(timer)
  }, [step])
  useLayoutEffect(() => {
    if (!leave) return
    const root = document.documentElement.dataset
    root.arrived = ''
    const timer = setTimeout(onGone, LEAVES)
    return () => {
      clearTimeout(timer)
      delete root.arrived
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when there is something to show
  }, [leave])
  if (leave) return null
  const color = { load: undefined, film: HUES[way.hue].soft, end: 'var(--color-ground)' }[step as Exclude<typeof step, 'late'>]
  return (
    <div ref={cover} role="status" aria-label={`Влизаме в „${way.name}“`} onClick={finish} className="fixed inset-0 z-50 overflow-hidden" style={{ background: color }}>
      {step !== 'end' && <div ref={scene} className="phone-scene go-in"><Film sheets={sheetsOf(way)} lasts={LASTS} end={{ color: 'var(--color-ground)', from: 0.93, to: 0.98 }} onStart={start} onEnd={finish} /></div>}
    </div>
  )
}
