'use client'

import { useState } from 'react'
import { daysUntil, shortDate } from '@/lib/dates'
import { kilos } from '@/lib/pets'

const W = 320
const LOW = 84
const HIGH = 26

/** The weighings as a line; sliding a finger over it shows each one. */
export function Weights({ weights }: { weights: { day: string; kg: number }[] }) {
  const [picked, setPicked] = useState<number | null>(null)
  const all = weights.map((w) => w.kg)
  const [min, max] = [Math.min(...all), Math.max(...all)]
  const span = daysUntil(weights.at(-1)!.day, weights[0].day)
  const points = weights.map((w) => ({ x: 10 + (daysUntil(w.day, weights[0].day) / span) * (W - 20), y: LOW - ((w.kg - min) / (max - min || 1)) * (LOW - HIGH) }))
  const at = Math.min(picked ?? weights.length - 1, weights.length - 1)
  const { x, y } = points[at]
  const anchor = x < 40 ? 'start' : x > W - 40 ? 'end' : 'middle'
  const textX = anchor === 'start' ? 2 : anchor === 'end' ? W - 2 : x
  // Under the point when the line comes down to it, or the two would cross.
  const under = at > 0 && points[at - 1].y < y - 1
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const to = ((e.clientX - box.left) / box.width) * W
    setPicked(points.reduce((best, p, i) => (Math.abs(p.x - to) < Math.abs(points[best].x - to) ? i : best), 0))
  }
  return (
    <svg role="img" aria-label={`Килограми: ${weights.map((w) => `${shortDate(w.day)} ${kilos(w.kg)}`).join(', ')}`} viewBox={`0 0 ${W} 122`} onPointerDown={pick} onPointerMove={pick} className="mt-2 block w-full touch-pan-y">
      <path d={`M0 96H${W}`} className="stroke-line" />
      <path d={`M${points.map((p) => `${p.x} ${p.y}`).join('L')}`} fill="none" className="stroke-pine" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => <circle key={weights[i].day} cx={p.x} cy={p.y} r={i === at ? 7 : 4} className="fill-pine stroke-white" strokeWidth="2" />)}
      <text x={textX} y={under ? y + 23 : y - 13} textAnchor={anchor} className="fill-ink text-[14px] font-extrabold">{kilos(weights[at].kg)} кг</text>
      <text x={textX} y="116" textAnchor={anchor} className="fill-soft text-[14px]">{shortDate(weights[at].day)}</text>
    </svg>
  )
}
