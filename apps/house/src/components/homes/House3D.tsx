'use client'

import { useEffect, useRef, useState } from 'react'
import { HUES, KINDS, type HomeHue, type HomeKind } from '@/lib/homeRules'
import { keysOf } from '@/lib/text'

/** The rendered pictures: `side` is one frame, turning from left to right, `cols` in a row. */
type Sheet = { url: string; side: number; cols: number; frames: number }
export type Look = { kind: HomeKind | 'empty'; hue: HomeHue }
const HERO: Sheet = { url: '/3d/hero.webp', side: 640, cols: 6, frames: 36 }
const sheetOf = ({ kind, hue }: Look): Sheet => ({ url: kind === 'empty' ? '/3d/empty.webp' : `/3d/${kind}-${hue}.webp`, side: 480, cols: 8, frames: 40 })

/** Decoded ahead, so the first drawing does not make the animation stop. */
export async function loadPicture(url: string): Promise<ImageBitmap | HTMLImageElement> {
  const img = new Image()
  img.src = url
  await img.decode()
  return createImageBitmap(img).catch(() => img)
}
export const freePicture = (p: ImageBitmap | HTMLImageElement) => 'close' in p && p.close()
export const isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** The house as one small picture. */
export function HousePicture({ kind, hue, className = '' }: Look & { className?: string }) {
  const cell = { x: keysOf(HUES).indexOf(hue), y: keysOf(KINDS).indexOf(kind as HomeKind) }
  if (kind === 'empty') return null
  return <span aria-hidden className={`block aspect-square bg-[url(/3d/stills.webp)] bg-[length:400%_300%] ${className}`} style={{ backgroundPosition: `${(cell.x / 3) * 100}% ${(cell.y / 2) * 100}%` }} />
}

/**
 * The house in 3D, turning a little by itself. It is drawn on a canvas from ready pictures, the two nearest ones mixed,
 * so it stays smooth on a phone. In a row with `data-rail` it also turns with the finger. Fills the width of its place, which has to be square.
 */
export function House3D({ kind, hue, hero = false, still = false, facing = false, className = '' }: Look & { hero?: boolean; /** Far from the screen: only the small picture. */ still?: boolean; /** Turns to the viewer and stays. */ facing?: boolean; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pull = useRef(0)
  const face = useRef(facing)
  const [drawn, setDrawn] = useState('')
  const sheet = hero ? HERO : sheetOf({ kind, hue })
  const { url, side, cols, frames } = sheet
  useEffect(() => {
    face.current = facing
  }, [facing])
  useEffect(() => {
    if (still) return
    let frame = 0
    let gone = false
    let picture: ImageBitmap | HTMLImageElement | null = null
    const calm = isStill()
    void loadPicture(url).then((p) => {
      if (gone) return freePicture(p)
      picture = p
      const c = canvas.current!
      const g = c.getContext('2d')!
      const rail = c.closest('[data-rail]')
      let at = 0
      let shown = -1
      let last = 0
      let size = 0
      const put = (i: number) => g.drawImage(p, (i % cols) * side, Math.floor(i / cols) * side, side, side, 0, 0, size, size)
      const step = (t: number) => {
        frame = requestAnimationFrame(step)
        const dt = Math.min(60, t - last)
        last = t
        let want = calm ? 0 : Math.sin(t / 1700) * (hero ? 0.8 : 0.34)
        if (rail) {
          const a = rail.getBoundingClientRect()
          const b = c.getBoundingClientRect()
          const off = (b.left + b.width / 2 - a.left - a.width / 2) / a.width
          if (Math.abs(off) > 1.1) return
          want += off * 1.3
        }
        pull.current *= Math.exp(-dt / 1100)
        want = face.current ? 0 : want + pull.current
        at += (want - at) * (1 - Math.exp(-dt / (face.current ? 60 : 110)))
        const pos = Math.max(0, Math.min(frames - 1, ((at + 1) / 2) * (frames - 1)))
        const wide = Math.round(Math.min(side, c.offsetWidth * (window.devicePixelRatio || 1)))
        if (!wide) return
        if (wide !== size) {
          size = c.width = c.height = wide
          shown = -1
        }
        if (Math.abs(pos - shown) < 0.02) return
        shown = pos
        const first = Math.floor(pos)
        g.globalAlpha = 1
        g.clearRect(0, 0, size, size)
        put(first)
        if (pos - first > 0.02) {
          g.globalAlpha = pos - first
          put(first + 1)
        }
      }
      frame = requestAnimationFrame((t) => {
        last = t
        step(t)
        setDrawn(url)
      })
    }).catch(() => {}) // The small picture stays.
    return () => {
      gone = true
      cancelAnimationFrame(frame)
      if (picture) freePicture(picture)
    }
  }, [url, side, cols, frames, hero, still])
  const ready = !still && drawn === url
  return (
    <span
      className={`relative block aspect-square w-full ${hero ? 'touch-none' : ''} ${className}`}
      onPointerMove={hero ? (e) => { if (e.buttons) pull.current = Math.max(-1.2, Math.min(1.2, pull.current + e.movementX / 150)) } : undefined}
    >
      {!hero && !ready && <HousePicture kind={kind} hue={hue} className="absolute inset-0" />}
      <canvas ref={canvas} aria-hidden className={`absolute inset-0 size-full ${ready ? '' : 'opacity-0'} ${hero || kind === 'empty' ? 'transition-opacity duration-300' : ''}`} />
    </span>
  )
}

/** A house on its own colour, cut to a wide picture. */
export const HouseBanner = ({ kind, hue, height, className = '' }: Look & { height: number; className?: string }) => (
  <div className={`relative shrink-0 overflow-hidden transition-colors duration-500 ${className}`} style={{ height, background: HUES[hue].soft }}>
    <div className="absolute left-1/2 -translate-x-1/2" style={{ width: Math.min(height * 1.42, 380), top: height * -0.18 }}><House3D kind={kind} hue={hue} /></div>
  </div>
)
