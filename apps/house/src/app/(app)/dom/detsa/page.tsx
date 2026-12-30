'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { Icon } from '@/components/Icon'
import { KidPage } from '@/components/kids/KidPage'
import { KidView } from '@/components/kids/KidPicture'
import { KidSheets, type Open } from '@/components/kids/KidSheets'
import { PARTS } from '@/components/kids/look'
import { Week } from '@/components/kids/Week'
import { BackLink } from '@/components/ui'
import { todayIso } from '@/lib/dates'
import { gearOf, hm, inTime, kidUrl, nextOf, type KidPart } from '@/lib/kids'
import { useStore } from '@/lib/store'

/** All the children with their common week, or one of them with `?koe=`. */
function Kids() {
  const { data } = useStore()
  const { kids } = data
  const router = useRouter()
  const params = useSearchParams()
  const [open, setOpen] = useState<Open | null>(null)
  const [day, setDay] = useState(todayIso())
  const kid = kids.find((k) => k.id === params.get('koe'))
  const part = params.get('chast') ?? ''
  if (kid) return <KidPage key={kid.id + part} kid={kid} part={part in PARTS ? (part as KidPart) : undefined} />
  return (
    <main className="page">
      <div className="flex items-center gap-3">
        <BackLink href="/dom" />
        <h1 className="flex-1">Деца</h1>
        {kids.length > 0 && <button aria-label="Добави дете" onClick={() => setOpen({ is: 'new-kid' })} className="press grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-pine"><Icon name="plus" /></button>}
      </div>
      {kids.length ? (
        <>
          <ul className={`my-4 grid gap-3 ${kids.length > 1 ? 'grid-cols-2' : ''}`}>
            {kids.map((k) => {
              const next = nextOf(data, k.id)
              return (
                <li key={k.id} className="min-w-0">
                  <Link href={kidUrl(k.id)} className="press card block h-full overflow-hidden">
                    <span className="relative block h-[170px] overflow-hidden bg-mist"><KidView kid={k} gear={gearOf(data, k.id, day)} className="bottom-2 h-[142px]" /></span>
                    <span className="block px-3.5 pt-2.5 pb-3">
                      <span className="block truncate text-[22px] leading-7 font-black">{k.name}</span>
                      <span className="note block break-words">{next ? <>{next.item.title}<br />{inTime(next.day)}{next.at && ` в ${hm(next.at)}`}</> : 'няма занимания'}</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
          <Week day={day} onDay={setDay} onOpen={setOpen} />
          <div className="foot"><button className="main-btn" onClick={() => setOpen({ is: 'pick' })}>Запиши</button></div>
        </>
      ) : (
        <>
          <div className="relative mt-4 h-[240px] overflow-hidden rounded-[24px]"><KidView kid={{ cut: 'curly', hair: 'brown', skin: 'light', shirt: 'coral', born: null }} gear="ball" playful className="bottom-3 h-[190px]" /></div>
          <p className="mt-4 text-center">Още няма никой тук. Когато добавиш дете, тук ще са седмицата му, часовете при лекар, ваксините, растежът и спомените.</p>
          <div className="foot"><button className="main-btn" onClick={() => setOpen({ is: 'new-kid' })}>Добави дете</button></div>
        </>
      )}
      {open && <KidSheets open={open} onOpen={setOpen} day={day} onAdded={(id) => { setOpen(null); router.push(kidUrl(id)) }} />}
    </main>
  )
}

export default function KidsPage() {
  return (
    <Suspense>
      <Kids />
    </Suspense>
  )
}
