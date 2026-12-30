'use client'

import { babyDrawing, kidDrawing } from '@/components/kids/drawings'
import type { Open } from '@/components/kids/KidSheets'
import { Weights } from '@/components/pets/Weights'
import { monthName, shortDate } from '@/lib/dates'
import { isBaby, measuresOf, showSize } from '@/lib/kids'
import { useStore } from '@/lib/store'
import type { Kid } from '@/lib/types'

const SHOWN = 5

/** The marks on the frame of a door, the way heights are kept at home. */
function Door({ kid, marks }: { kid: Kid; marks: { day: string; value: number }[] }) {
  if (!marks.length)
    return (
      <div className="mt-3.5 rounded-[24px] bg-leaf-tint p-[18px] text-leaf-ink">
        <b className="block text-[24px] leading-[29px] font-black">Още няма резка</b>
        Премери {kid.name} и тя ще се появи на вратата.
      </div>
    )
  const shown = marks.slice(-SHOWN)
  const last = shown.at(-1)!
  const top = Math.max(...shown.map((m) => m.value))
  const low = Math.min(...shown.map((m) => m.value), top - 12)
  const y = (cm: number) => 76 + ((top - cm) / (top - low)) * 118
  const grown = marks.length > 1 ? Math.round((last.value - marks.at(-2)!.value) * 10) / 10 : 0
  // The words of close marks are pushed down, so that they don't lie over each other.
  const words: { day: string; text: string; y: number }[] = []
  let free = y(last.value) + (grown > 0 ? 31 : 17) + 17
  for (const m of shown.slice(0, -1).reverse()) {
    const at = Math.max(y(m.value) + 5, free)
    words.push({ day: m.day, text: `${showSize(m.value)}, ${monthName(`${m.day}T12:00:00`).slice(0, 3).toLowerCase()} ${m.day.slice(0, 4)}`, y: at })
    free = at + 19
  }
  return (
    <svg role="img" aria-label={`Ръст: ${marks.map((m) => `${shortDate(m.day)} ${showSize(m.value)} см`).join(', ')}`} viewBox="0 0 354 300" className="mt-3.5 block w-full rounded-[24px]">
      <path d="M0 0h354v300H0z" fill="#ffd98a" />
      <path d="M0 262h354v38H0z" fill="#c46f1a" />
      <path d="M168 18h200v246H168z" fill="#fff" />
      <path d="M196 44h172v220H196z" fill="#6cc3a1" />
      <circle cx="334" cy="226" r="9" fill="#f5b82e" />
      <svg x="8" y="66" width="190" height="206" viewBox="0 23 200 192" className="kid kid-park" dangerouslySetInnerHTML={{ __html: isBaby(kid) ? babyDrawing(kid) : kidDrawing(kid) }} />
      {shown.map((m) => <path key={m.day} d={`M168 ${y(m.value)}h${m === last ? 28 : 20}`} stroke={m === last ? '#e5533d' : '#12302b'} strokeWidth={m === last ? 5 : 3} strokeLinecap="round" />)}
      <rect x="204" y={y(last.value) - 17} width="142" height={grown > 0 ? 48 : 34} rx="14" fill="#fff" />
      <text x="216" y={y(last.value) + 7} className="fill-ink text-[22px] font-black">{showSize(last.value)} см</text>
      {grown > 0 && <text x="216" y={y(last.value) + 24} className="fill-ink text-[13px] font-semibold">с {showSize(grown)} см повече</text>}
      {words.map((w) => <text key={w.day} x="204" y={w.y} className="fill-[#0b3b30] text-[13px] font-extrabold">{w.text}</text>)}
    </svg>
  )
}

export function Growth({ kid, onOpen }: { kid: Kid; onOpen: (open: Open) => void }) {
  const { kid_items } = useStore().data
  const weights = measuresOf(kid_items, kid.id, 'kg').map(({ day, value }) => ({ day, kg: value }))
  const measures = kid_items.filter((i) => i.kind === 'measure' && i.kid_id === kid.id)
  return (
    <>
      <Door kid={kid} marks={measuresOf(kid_items, kid.id, 'cm')} />
      <section className="card mt-3 p-4">
        <h2>Килограми</h2>
        {weights.length > 0 && <p><b className="text-[34px] leading-[38px] font-black tabular-nums">{showSize(weights.at(-1)!.kg)}</b> кг</p>}
        {weights.length > 1 ? <Weights weights={weights} /> : <p className="note mt-1.5">След второто мерене тук има графика.</p>}
      </section>
      <section className="card mt-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2>Размери</h2>
          <button className="soft-btn h-11 px-4 text-[16px]" onClick={() => onOpen({ is: 'sizes' })}>Промени</button>
        </div>
        <div className="mt-2 flex divide-x-2 divide-line text-center">
          {([['clothes', 'дрехи'], ['shoes', 'обувки'], ['hat', 'шапка']] as const).map(([key, label]) => <span key={key} className="min-w-0 flex-1 px-1"><b className="block truncate text-[24px] leading-8 font-black">{kid.sizes[key] || '–'}</b><span className="note">{label}</span></span>)}
        </div>
      </section>
      {measures.length > 0 && <button className="mx-1 mt-2 min-h-11 text-left font-extrabold text-pine" onClick={() => onOpen({ is: 'measures' })}>Всички мерения</button>}
    </>
  )
}
