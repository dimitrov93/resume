'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Growth } from '@/components/kids/Growth'
import { Contacts, Doctor, Memories, Vaccines } from '@/components/kids/KidParts'
import { Face, KidView } from '@/components/kids/KidPicture'
import { KidSheets, type Open } from '@/components/kids/KidSheets'
import { PARTS } from '@/components/kids/look'
import { Medicines } from '@/components/kids/Medicines'
import { School } from '@/components/kids/School'
import { Week } from '@/components/kids/Week'
import { BackLink } from '@/components/ui'
import { todayIso } from '@/lib/dates'
import { aboutKid, allergyText, gearOf, kidUrl, partNotes, schoolName, showBlood, type KidPart } from '@/lib/kids'
import { useStore } from '@/lib/store'
import { keysOf } from '@/lib/text'
import type { Kid } from '@/lib/types'

const PAGES: Record<KidPart, { page: React.ComponentType<{ kid: Kid; onOpen: (open: Open) => void }>; button: string; open: Open }> = {
  lekar: { page: Doctor, button: 'Запиши час', open: { is: 'visit-edit' } },
  vaksini: { page: Vaccines, button: '', open: { is: 'pick' } },
  rastezh: { page: Growth, button: 'Премери', open: { is: 'measure' } },
  gradina: { page: School, button: 'Запиши', open: { is: 'school' } },
  spomeni: { page: Memories, button: 'Добави спомен', open: { is: 'memory' } },
  kontakti: { page: Contacts, button: 'Добави контакт', open: { is: 'person' } },
}

/** One child: its week and what is running, or one of its parts with `&chast=`. */
export function KidPage({ kid, part }: { kid: Kid; part?: KidPart }) {
  const { data } = useStore()
  const router = useRouter()
  const [open, setOpen] = useState<Open | null>(null)
  const [day, setDay] = useState(todayIso())
  const label = (p: KidPart) => (p === 'gradina' ? schoolName(kid) : PARTS[p].label)
  const sheets = open && <KidSheets open={open} onOpen={setOpen} kid={kid.id} day={day} onAdded={() => setOpen(null)} onDropped={() => router.replace('/dom/detsa')} />

  if (part) {
    const { page: Page, button, open: to } = PAGES[part]
    return (
      <main className="page">
        <div className="flex items-center gap-3">
          <BackLink href={kidUrl(kid.id)} />
          <h1 className="min-w-0 flex-1 truncate">{label(part)}</h1>
          <Face kid={kid} size={46} />
        </div>
        <Page kid={kid} onOpen={setOpen} />
        {button && <div className="foot"><button className="main-btn" onClick={() => setOpen(to)}>{button}</button></div>}
        {sheets}
      </main>
    )
  }

  const notes = partNotes(kid, data.kid_items)
  const known = !!kid.blood || kid.allergies.length > 0
  return (
    <main className="page pt-0!">
      <div className="relative -mx-[18px] h-[320px] overflow-hidden bg-mist">
        <KidView kid={kid} gear={gearOf(data, kid.id, day)} playful className="bottom-9 h-[178px]" />
        <div className="absolute inset-x-[18px] flex items-start gap-3" style={{ top: 'calc(env(safe-area-inset-top) + 20px)' }}>
          <BackLink href="/dom/detsa" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate">{kid.name}</h1>
            <p className="text-[16px] leading-5 font-extrabold">{aboutKid(kid)}</p>
          </div>
          <button aria-label="Промени данните" onClick={() => setOpen({ is: 'kid' })} className="press grid size-12 shrink-0 place-items-center rounded-[18px] bg-white text-pine"><Icon name="pencil" /></button>
        </div>
      </div>
      <div className="relative -mx-[18px] -mt-6 rounded-t-[28px] bg-ground px-[18px] pt-4">
        <button onClick={() => setOpen({ is: known ? 'emergency' : 'emergency-edit' })} className="press flex min-h-[72px] w-full items-center gap-3.5 rounded-[24px] bg-coral-tint px-4 py-3 text-left text-coral-ink">
          {kid.blood ? <b className="shrink-0 text-[32px] leading-9 font-black">{showBlood(kid.blood)}</b> : <Icon name="alert" size={28} className="shrink-0" />}
          <span className="min-w-0 flex-1 font-extrabold break-words">{known ? allergyText(kid) : 'Кръвна група и алергии'}<span className="block text-[15px] leading-5 font-semibold">{known ? 'Спешна карта' : 'Още не са записани'}</span></span>
          <Icon name="next" size={22} className="shrink-0" />
        </button>
        <Medicines kid={kid} onOpen={setOpen} />
        <div className="mt-3"><Week kid={kid.id} day={day} onDay={setDay} onOpen={setOpen} /></div>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {keysOf(PARTS).map((p) => (
            <Link key={p} href={kidUrl(kid.id, p)} className={`press flex min-h-[104px] min-w-0 flex-col justify-between gap-2 rounded-[24px] px-3.5 py-3 ${PARTS[p].tint}`}>
              <Icon name={PARTS[p].icon} size={26} weight={2} />
              <span className="min-w-0"><b className="block text-[18px] leading-[23px] font-black">{label(p)}</b><span className="block text-[15px] leading-5 break-words">{notes[p]}</span></span>
            </Link>
          ))}
        </div>
      </div>
      <div className="foot"><button className="main-btn" onClick={() => setOpen({ is: 'pick' })}>Запиши</button></div>
      {sheets}
    </main>
  )
}
