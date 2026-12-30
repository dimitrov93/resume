'use client'

import { useEffect, useRef } from 'react'
import { freePicture, isStill, loadPicture } from './House3D'

const SHEETS = ['/3d/enter1.webp', '/3d/enter2.webp']
const W = 360
const H = 779
const COLS = 8
const EACH = 36
const FRAMES = EACH * SHEETS.length
const LASTS = 1280
/** With a slow connection the door is not waited for. */
const PATIENCE = 2500

/** Walks through the door of the house into the app, once `go` is set. The pictures load as soon as it is on the page. */
export function Door({ go, onIn }: { go: boolean; onIn: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const veil = useRef<HTMLDivElement>(null)
  const done = useRef(onIn)
  const pictures = useRef<Promise<(ImageBitmap | HTMLImageElement)[] | null>>(undefined)
  useEffect(() => {
    done.current = onIn
  }, [onIn])
  useEffect(() => {
    const loading = Promise.all(SHEETS.map(loadPicture)).catch(() => null)
    pictures.current = loading
    return () => void loading.then((all) => all?.forEach(freePicture))
  }, [])
  useEffect(() => {
    if (!go) return
    let frame = 0
    let gone = false
    const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), PATIENCE))
    void Promise.race([pictures.current, late]).then((all) => {
      if (gone) return
      if (!all || isStill()) return done.current()
      const g = canvas.current!.getContext('2d')!
      let from = 0
      let shown = -1
      const step = (t: number) => {
        from ||= t
        const x = (t - from) / LASTS
        const n = Math.min(FRAMES - 1, Math.floor((x / 0.94) * FRAMES))
        if (n !== shown) {
          shown = n
          const i = n % EACH
          g.clearRect(0, 0, W, H)
          g.drawImage(all[Math.floor(n / EACH)], (i % COLS) * W, Math.floor(i / COLS) * H, W, H, 0, 0, W, H)
        }
        veil.current!.style.opacity = String(Math.max(0, Math.min(1, (x - 0.8) / 0.16)))
        if (x < 1) frame = requestAnimationFrame(step)
        else done.current()
      }
      frame = requestAnimationFrame(step)
    })
    return () => {
      gone = true
      cancelAnimationFrame(frame)
    }
  }, [go])
  return (
    <>
      <canvas ref={canvas} width={W} height={H} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      <div ref={veil} aria-hidden className="pointer-events-none fixed inset-0 bg-[#ffe2a0] opacity-0" />
    </>
  )
}
