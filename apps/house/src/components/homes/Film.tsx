'use client'

import { useEffect, useRef } from 'react'
import { freePicture, isStill, loadPicture } from './House3D'

const W = 360
const H = 779
const COLS = 8
/** Frames in one sheet. */
const EACH = 36
/** With a slow connection the film is not waited for. */
const PATIENCE = 2500

type Props = {
  sheets: string[]
  lasts: number
  /** What the last frame turns into: from which part of the film it begins to cover the screen, and until when. */
  end: { color: string; from: number; to: number }
  go?: boolean
  onStart?: () => void
  onEnd: () => void
}

/**
 * A short film from ready pictures, drawn on a canvas over its whole place (class `phone-scene`), once `go` is set.
 * The pictures load as soon as it is on the page. When they do not come, or the person wants less motion, it ends at once.
 */
export function Film({ sheets, lasts, end, go = true, onStart, onEnd }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const veil = useRef<HTMLDivElement>(null)
  const pictures = useRef<(ImageBitmap | HTMLImageElement | undefined)[]>([])
  const failed = useRef(false)
  const now = useRef({ end, lasts, onStart, onEnd })
  const key = sheets.join()
  useEffect(() => {
    now.current = { end, lasts, onStart, onEnd }
  })
  useEffect(() => {
    if (isStill()) return
    let gone = false
    const got: typeof pictures.current = []
    pictures.current = got
    failed.current = false
    key.split(',').forEach((url, i) => void loadPicture(url).then(
      (p) => (gone ? freePicture(p) : (got[i] = p)),
      () => (failed.current = true),
    ))
    return () => {
      gone = true
      got.forEach((p) => p && freePicture(p))
    }
  }, [key])
  useEffect(() => {
    if (!go) return
    const { end, lasts } = now.current
    const frames = EACH * key.split(',').length
    let frame = 0
    let last = 0
    let at = 0
    let waited = 0
    let shown = -1
    const step = (t: number) => {
      const passed = last ? Math.min(100, t - last) : 0
      last = t
      const x = Math.min(1, (at + (shown < 0 ? 0 : passed)) / lasts)
      const n = Math.min(frames - 1, Math.floor((x / end.to) * frames))
      const sheet = Math.floor(n / EACH)
      const picture = pictures.current[sheet]
      if (!picture) {
        // The next part is still on its way: the last frame stays.
        waited += passed
        if (isStill() || failed.current || waited > PATIENCE) return now.current.onEnd()
        frame = requestAnimationFrame(step)
        return
      }
      if (shown < 0) now.current.onStart?.()
      at = x * lasts
      if (n !== shown) {
        shown = n
        const g = canvas.current!.getContext('2d')!
        const i = n % EACH
        g.clearRect(0, 0, W, H)
        g.drawImage(picture, (i % COLS) * W, Math.floor(i / COLS) * H, W, H, 0, 0, W, H)
      }
      veil.current!.style.opacity = String(Math.max(0, Math.min(1, (x - end.from) / (end.to - end.from))))
      if (x < 1) frame = requestAnimationFrame(step)
      else now.current.onEnd()
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [go, key])
  return (
    <>
      <canvas ref={canvas} width={W} height={H} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      <div ref={veil} aria-hidden className="pointer-events-none absolute -inset-[200vmax] opacity-0" style={{ background: end.color }} />
    </>
  )
}

const DOOR = ['/3d/enter1.webp', '/3d/enter2.webp']
/** From the sign-in through the door of the house. */
export const Door = ({ go, onIn }: { go: boolean; onIn: () => void }) => <Film sheets={DOOR} lasts={1280} end={{ color: '#ffe2a0', from: 0.8, to: 0.96 }} go={go} onEnd={onIn} />
