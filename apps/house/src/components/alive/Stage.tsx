'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { isStill } from '@/components/homes/House3D'
import { Icon, type IconName } from '@/components/Icon'
import { opened } from '@/lib/opening'
import type { Daytime } from '@/lib/alive'
import { aliveFailed } from '@/lib/aliveOn'
import type { Scene, SceneLook, SpotName, YardLook } from './scene'

/** What a thing in the yard is called; `icon` is its sign, which only what needs something has. */
export type Pin = { name: SpotName; label: string; icon?: IconName; late?: boolean }
type Look = Omit<SceneLook, 'still'>
type Props = { look: Look; yard: YardLook; pins: Pin[]; /** How many parts of the house shine. */ lit: number; daytime: Daytime; focus: SpotName | null; /** Grows when everything for today is done. */ party: number; /** Grows for each `cheer`. */ cheer: { name: SpotName; n: number } | null; onPick: (name: SpotName) => void; onOrb: () => void; onOutside: () => void }

/** The house stays when another page is opened, so it is there at once on the way back. */
let kept: { key: string; canvas: HTMLCanvasElement; scene: Scene; still: boolean; /** The first flight to the house was seen. */ landed: boolean } | null = null
const sceneFile = () => import('./scene')

async function getScene(look: Look, yard: YardLook, w: number, h: number) {
  const still = isStill()
  const key = JSON.stringify([look, still])
  if (kept?.key === key) return kept
  const { createScene } = await sceneFile()
  kept?.scene.dispose()
  kept = null
  const canvas = document.createElement('canvas')
  canvas.className = 'alive-view'
  const scene = createScene(canvas, { ...look, still })
  scene.setYard(yard)
  scene.resize(w, h, ratio())
  await scene.warm()
  kept = { key, canvas, scene, still, landed: still }
  return kept
}
/** Sharper than this is not seen; a phone that can't keep up gets less (`slower`). */
let most = 2
const ratio = () => Math.min(window.devicePixelRatio || 1, most)
const FLIGHT = 2.3

/** A spark flies from the finger to the part of the house that it lights. */
function spark(from: { x: number; y: number }, to: { x: number; y: number }, then: () => void) {
  const el = document.createElement('i')
  el.className = 'alive-spark'
  document.body.append(el)
  const side = { x: from.x + (to.x - from.x) * 0.15 - 30, y: Math.min(from.y, to.y) - 60 }
  const frames = Array.from({ length: 21 }, (_, i) => {
    const u = i / 20
    const at = (k: 'x' | 'y') => (1 - u) ** 2 * from[k] + 2 * (1 - u) * u * side[k] + u * u * to[k]
    return { transform: `translate(${at('x')}px, ${at('y')}px) scale(${0.5 + 1.1 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.1))})` }
  })
  void el.animate(frames, { duration: 720, easing: 'cubic-bezier(.45, .05, .6, 1)' }).finished.catch(() => {}).then(() => {
    el.remove()
    then()
  })
}

export function Stage({ look, yard, pins, lit, daytime, focus, party, cheer, onPick, onOrb, onOutside }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const place = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<Scene | null>(null)
  /** The signs come when the camera has arrived. */
  const [landed, setLanded] = useState(false)
  const lookKey = JSON.stringify(look)
  const yardKey = JSON.stringify(yard)
  const size = () => [stage.current!.clientWidth, stage.current!.clientHeight] as const
  const load = useEffectEvent(() => getScene(look, yard, ...size()))
  const outside = useEffectEvent(onOutside)

  const putSigns = useEffectEvent((s: Scene) => {
    for (const el of stage.current!.querySelectorAll<HTMLElement>('[data-spot]')) {
      const name = el.dataset.spot as SpotName | 'orb'
      const { x, y } = name === 'orb' ? s.orb() : s.pin(name)
      // At the edge of a narrow screen a sign stays whole.
      const inside = name === 'orb' ? x : Math.min(size()[0] - 24, Math.max(24, x))
      el.style.transform = `translate3d(${inside.toFixed(2)}px, ${y.toFixed(2)}px, 0)`
    }
  })

  useEffect(() => {
    let here = true
    let stop = () => {}
    void (async () => {
      const got = await load().catch((e) => {
        console.warn(e)
        aliveFailed()
        return null
      })
      if (!got || !here) return
      const { canvas, scene: s, still } = got
      place.current!.append(canvas)
      const fit = () => s.resize(...size(), ratio())
      fit()
      const redraw = () => {
        s.settle()
        putSigns(s)
      }
      setScene(s)
      if (got.landed) setLanded(true)
      const watch = new ResizeObserver(() => {
        fit()
        if (still) redraw()
      })
      watch.observe(stage.current!)

      let frame = 0
      let last = 0
      let even = 1 / 60
      let seen = 0
      let [sum, count] = [0, 0]
      let flown = 0
      const loop = (t: number) => {
        frame = requestAnimationFrame(loop)
        // Nothing is drawn while the list or a sheet is over it.
        if (window.scrollY > stage.current!.clientHeight - 60 || document.querySelector('dialog[open]')) {
          last = 0
          return
        }
        const real = last ? Math.min((t - last) / 1000, 0.05) : 1 / 60
        last = t
        // One late frame must not show as a jump.
        even += (real - even) * (Math.abs(real - even) > 0.012 ? 0.5 : 0.12)
        if (++seen > 40) {
          sum += real
          if (++count === 45) {
            // A little less sharp, but smooth.
            if (sum / 45 > 0.0195 && ratio() > 1.25) {
              most = Math.max(1.25, ratio() - 0.25)
              fit()
            }
            ;[sum, count] = [0, 0]
          }
        }
        s.step(even)
        putSigns(s)
        if (got.landed) return
        flown += even
        if (flown < FLIGHT) return
        got.landed = true
        setLanded(true)
      }
      const start = () => {
        if (!here) return
        canvas.dataset.on = ''
        if (still) redraw()
        else frame = requestAnimationFrame(loop)
      }
      // The flight to the house begins when the opening screen has left.
      if (got.landed) start()
      else void opened.then(() => setTimeout(start, 350))

      let from: { x: number; at: number; moved: boolean } | null = null
      const down = (e: PointerEvent) => {
        from = { x: e.clientX, at: e.timeStamp, moved: false }
        canvas.setPointerCapture(e.pointerId)
        s.grab()
      }
      const move = (e: PointerEvent) => {
        if (!from || e.clientX === from.x) return
        s.drag(e.clientX - from.x, (e.timeStamp - from.at) / 1000)
        from = { x: e.clientX, at: e.timeStamp, moved: true }
        if (still) redraw()
      }
      const up = () => {
        if (!from) return
        const tapped = !from.moved
        from = null
        s.drop()
        if (tapped) outside()
      }
      const on = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]] as [string, EventListener][]
      for (const [name, f] of on) canvas.addEventListener(name, f)
      stop = () => {
        cancelAnimationFrame(frame)
        watch.disconnect()
        for (const [name, f] of on) canvas.removeEventListener(name, f)
        s.focus(null)
        canvas.remove()
      }
    })()
    return () => {
      here = false
      stop()
    }
  }, [lookKey])

  /** A picture that does not move is drawn again after a change. */
  const changed = useEffectEvent(() => {
    if (!kept?.still) return
    kept.scene.settle()
    putSigns(kept.scene)
  })
  const giveYard = useEffectEvent(() => scene?.setYard(yard))
  useEffect(() => {
    giveYard()
    changed()
  }, [scene, yardKey])
  useEffect(() => {
    scene?.daytime(daytime)
    changed()
  }, [scene, daytime])
  useEffect(() => {
    scene?.focus(focus)
    changed()
  }, [scene, focus])
  useEffect(() => {
    if (scene && party && !kept?.still) scene.party(11)
  }, [scene, party])
  useEffect(() => {
    if (cheer) scene?.cheer(cheer.name)
  }, [scene, cheer])

  /** Where the last tap was, for the spark. */
  const tap = useRef({ x: 0, y: 0, at: 0 })
  useEffect(() => {
    const onDown = (e: PointerEvent) => (tap.current = { x: e.clientX, y: e.clientY, at: Date.now() })
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [])
  const was = useRef<{ scene: Scene; lit: number } | null>(null)
  useEffect(() => {
    if (!scene) return
    const old = was.current?.scene === scene ? was.current.lit : lit
    was.current = { scene, lit }
    const done = () => {
      scene.light(was.current!.lit)
      changed()
    }
    const box = stage.current!.getBoundingClientRect()
    // Only for what was just done here, not for what came from another phone.
    if (lit <= old || kept?.still || Date.now() - tap.current.at > 4000 || window.scrollY > box.height * 0.7) return done()
    const to = scene.part(lit - 1)
    spark(tap.current, { x: to.x + box.left, y: to.y + box.top }, done)
  }, [scene, lit])

  return (
    <div ref={stage} className="alive-stage" data-time={daytime} data-hide={!landed || !!focus || undefined}>
      <div ref={place} className="contents" />
      <div className="alive-veil" />
      {scene && (
        <>
          <button data-spot="orb" aria-label="Смени времето от деня" onClick={onOrb} className="alive-orb" />
          {pins.map((p) => (
            <button key={p.name} data-spot={p.name} aria-label={p.label} onClick={() => onPick(p.name)} className="alive-pin" data-late={p.late || undefined}>
              {p.icon && <span><Icon name={p.icon} size={19} weight={2.4} /></span>}
            </button>
          ))}
        </>
      )}
    </div>
  )
}
