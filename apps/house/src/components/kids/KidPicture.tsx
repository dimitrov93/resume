'use client'

import { useState } from 'react'
import { babyDrawing, headDrawing, kidDrawing, type KidLook } from '@/components/kids/drawings'
import { WATER, memoryDrawing, placeDrawing } from '@/components/kids/places'
import { SHIRTS, isBaby } from '@/lib/kids'
import type { Activity, Kid, MemoryKind } from '@/lib/types'

type Drawn = KidLook & Pick<Kid, 'born'>

/** The drawing of a child, with what it needs for the activity of the day; a baby only sits. */
export function KidPicture({ kid, gear, className }: { kid: Drawn; gear?: Activity; className: string }) {
  const html = isBaby(kid) ? babyDrawing(kid) : kidDrawing(kid, gear)
  return <svg aria-hidden viewBox="0 4 200 214" className={`kid kid-${gear ?? 'park'} ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
}

/** Only the head, in a circle of the child's colour. */
export function Face({ kid, size = 42 }: { kid: KidLook; size?: number }) {
  return <svg aria-hidden width={size} height={size} viewBox="38 10 124 124" className="shrink-0 rounded-full" style={{ background: `${SHIRTS[kid.shirt].hex}40` }} dangerouslySetInnerHTML={{ __html: headDrawing(kid) }} />
}

const Scene = ({ html }: { html: string }) => <svg aria-hidden viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice" className="pointer-events-none absolute inset-0 size-full" dangerouslySetInnerHTML={{ __html: html }} />

/** Fills its box with the child in the place where it is that day. */
export function KidView({ kid, gear: asked, className, playful }: { kid: Drawn; gear?: Activity; className: string; /** Jumps when it is touched. */ playful?: boolean }) {
  const [times, setTimes] = useState(0)
  const gear = isBaby(kid) ? undefined : asked
  const child = <KidPicture kid={kid} gear={gear} className="h-full" />
  const place = `absolute left-1/2 -translate-x-1/2 ${className}`
  return (
    <>
      <Scene html={placeDrawing(gear)} />
      {playful ? (
        <button type="button" aria-label="Погъделичкай" onClick={() => setTimes(times + 1)} className={place}>
          <span key={times} className={`block h-full ${times ? 'pet-joy' : ''}`}>{child}</span>
        </button>
      ) : <span className={place}>{child}</span>}
      {gear === 'swim' && <Scene html={WATER} />}
    </>
  )
}

export const MemoryPicture = ({ kind }: { kind?: MemoryKind }) => <svg aria-hidden viewBox="0 0 150 128" preserveAspectRatio="xMidYMid slice" className="size-full" dangerouslySetInnerHTML={{ __html: memoryDrawing(kind) }} />
