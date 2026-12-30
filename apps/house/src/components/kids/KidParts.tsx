'use client'

import { useEffect, useState } from 'react'
import { Icon } from '@/components/Icon'
import { MemoryPicture } from '@/components/kids/KidPicture'
import { bookVaccine, type Open } from '@/components/kids/KidSheets'
import { DOCTOR_LOOK, ROLE_LOOK, VACCINE_LOOK } from '@/components/kids/look'
import { Medicines } from '@/components/kids/Medicines'
import { PhoneButton } from '@/components/kids/parts'
import { MEDICINE_LOOK } from '@/components/pets/care'
import { DueBadge, Tile, TwoLines } from '@/components/ui'
import { shortDate, todayIso } from '@/lib/dates'
import { ROLES, VACCINES, hm, inOrder, itemsOf, kidAge, lastFirst, vaccineTime, vaccinesOf } from '@/lib/kids'
import { useStore } from '@/lib/store'
import type { Kid, KidItem } from '@/lib/types'

type Props = { kid: Kid; onOpen: (open: Open) => void }
const ROW = 'press flex min-h-16 w-full items-center gap-3 py-2 text-left'

export function Doctor({ kid, onOpen }: Props) {
  const { kid_items } = useStore().data
  const visits = itemsOf(kid_items, kid.id, 'visit')
  const next = inOrder(visits.filter((v) => !v.done))
  const old = lastFirst([...visits.filter((v) => v.done), ...itemsOf(kid_items, kid.id, 'course').filter((c) => c.until! < todayIso())])
  return (
    <>
      <section className="card mt-3.5 px-4 py-3.5">
        <h2>Предстои</h2>
        {next.length ? next.map((v) => (
          <button key={v.id} onClick={() => onOpen({ is: 'visit', id: v.id })} className={ROW}>
            <Tile {...DOCTOR_LOOK} />
            <TwoLines title={v.title} note={[shortDate(v.day!), hm(v.at!), v.data.why].filter(Boolean).join(', ')} />
            <DueBadge date={v.day!} soon={7} tint="bg-honey" />
          </button>
        )) : <p className="note mt-1">Няма записан час.</p>}
      </section>
      <Medicines kid={kid} onOpen={onOpen} />
      <section className="card mt-3 px-4 py-3.5">
        <h2>Минали</h2>
        {old.length ? old.map((v) => (
          <button key={v.id} onClick={() => onOpen({ is: v.kind === 'visit' ? 'visit' : 'stop', id: v.id })} className={ROW}>
            <Tile {...(v.kind === 'visit' ? DOCTOR_LOOK : MEDICINE_LOOK)} />
            <TwoLines title={v.title} note={v.kind === 'visit' ? [shortDate(v.day!), v.note].filter(Boolean).join('. ') : `${shortDate(v.day!)} до ${shortDate(v.until!)}`} />
          </button>
        )) : <p className="note mt-1">Тук остава какво е казал лекарят.</p>}
      </section>
    </>
  )
}

export function Vaccines({ kid, onOpen }: Props) {
  const { edit, say } = useStore()
  const [all, setAll] = useState(false)
  const { born } = kid
  if (!born)
    return (
      <section className="card mt-3.5 p-4">
        <p>С рождения ден на {kid.name} календарът се попълва сам.</p>
        <button className="min-h-11 font-extrabold text-pine" onClick={() => onOpen({ is: 'kid' })}>Добави го</button>
      </section>
    )
  const { given, ahead, missed } = vaccinesOf(kid)
  const next = ahead[0]
  const markMissed = async () => {
    if (await edit('kids', kid.id, { vaccines: { ...kid.vaccines, ...Object.fromEntries(missed.map((v) => [v.key, ''])) } })) say('Отбелязани са като сложени.', () => void edit('kids', kid.id, { vaccines: kid.vaccines }))
  }
  const row = (v: (typeof VACCINES)[number]) => {
    const day = kid.vaccines[v.key]
    const time = vaccineTime(born, v)
    return (
      <button key={v.key} onClick={() => onOpen({ is: 'vaccine', code: v.key })} className={ROW}>
        <Tile {...VACCINE_LOOK} />
        <TwoLines title={v.name} note={day ? shortDate(day) : v.when} />
        {day === undefined ? <span className={`max-w-[38%] shrink-0 rounded-[13px] px-3 py-1.5 text-center text-[15px] leading-5 font-extrabold ${time.state === 'later' ? 'bg-chip' : 'bg-honey'}`}>{time.text}</span> : <span className="grid size-7 shrink-0 place-items-center rounded-full bg-leaf-ink text-white"><Icon name="check" size={16} weight={3.6} /></span>}
      </button>
    )
  }
  return (
    <>
      {missed.length > 1 ? (
        <div className="mt-3.5 grid justify-items-start gap-2.5 rounded-[24px] bg-sky-tint p-[18px] text-sky-ink">
          <b className="text-[24px] leading-[29px] font-black">{missed.length} ваксини още не са отбелязани</b>
          Ако са сложени навреме, отбележи ги наведнъж. Датите се допълват после, ако искаш.
          <button className="press h-[50px] rounded-2xl bg-white px-4 font-extrabold text-pine" onClick={() => void markMissed()}>Всички досега са сложени</button>
        </div>
      ) : next && (
        <div className="mt-3.5 grid justify-items-start gap-2.5 rounded-[24px] bg-sky-tint p-[18px] text-sky-ink">
          <span>Следваща ваксина, {vaccineTime(born, next).text}<b className="block text-[24px] leading-[29px] font-black">{next.name}</b></span>
          <button className="press h-[50px] rounded-2xl bg-white px-4 font-extrabold text-pine" onClick={() => onOpen(bookVaccine(next.key))}>Запиши час</button>
        </div>
      )}
      <section className="card mt-3 px-4 py-3.5">
        <h2>Предстоят</h2>
        {ahead.length ? ahead.map(row) : <p className="note mt-1">Всички са сложени.</p>}
      </section>
      <section className="card mt-3 px-4 py-3.5">
        <div className="flex items-center justify-between"><h2>Сложени</h2><span className="font-extrabold text-soft">{given.length} от {VACCINES.length}</span></div>
        {[...given].reverse().slice(0, all ? undefined : 3).map(row)}
        {!all && given.length > 3 && <button className="min-h-11 font-extrabold text-pine" onClick={() => setAll(true)}>Още {given.length - 3}</button>}
      </section>
      <p className="note mx-1 mt-3">По задължителния календар за 2026 г. Точния срок го казва личният лекар.</p>
    </>
  )
}

function MemoryPhoto({ item }: { item: KidItem }) {
  const { documentUrl } = useStore()
  const path = item.data.photo?.path
  const [photo, setPhoto] = useState<{ path: string; url: string | null } | null>(null)
  useEffect(() => {
    if (path) void documentUrl(path).then((url) => setPhoto({ path, url }))
  }, [path, documentUrl])
  // eslint-disable-next-line @next/next/no-img-element -- private, with a link that expires
  if (path && photo?.path === path && photo.url) return <img src={photo.url} alt="" onError={() => setPhoto({ path, url: null })} className="size-full object-cover" />
  return <MemoryPicture kind={item.data.memory} />
}
export function Memories({ kid, onOpen }: Props) {
  const list = lastFirst(itemsOf(useStore().data.kid_items, kid.id, 'memory'))
  if (!list.length) return <p className="mt-4">Първа дума, паднало зъбче, нещо смешно. Запиши го, докато го помните.</p>
  return (
    <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4">
      {list.map((m) => (
        <button key={m.id} onClick={() => onOpen({ is: 'memory', id: m.id })} className="press min-w-0 self-start rounded-lg bg-white p-2 pb-3 text-left shadow-[0_3px_0_rgb(18_48_43/0.12)] odd:-rotate-[1.4deg] even:rotate-[1.6deg]">
          <span className="mb-2 block h-32 overflow-hidden rounded"><MemoryPhoto item={m} /></span>
          <b className="block leading-[21px] font-black break-words">{m.title}</b>
          <span className="note line-clamp-3 break-words">{[kid.born && m.day! > kid.born ? `на ${kidAge(kid.born, m.day!)}` : shortDate(m.day!), m.note].filter(Boolean).join(', ')}</span>
        </button>
      ))}
    </div>
  )
}

export function Contacts({ kid, onOpen }: Props) {
  const list = itemsOf(useStore().data.kid_items, kid.id, 'person')
  if (!list.length) return <p className="mt-4">Личният лекар, учителят, треньорът, баба. Който вземе телефона, ще ги намери тук.</p>
  return (
    <ul className="card mt-3.5 px-4 py-1.5">
      {list.map((p) => {
        const role = p.data.role ?? 'other'
        return (
          <li key={p.id} className="flex min-h-16 items-center gap-3">
            <button onClick={() => onOpen({ is: 'person', id: p.id })} className="press flex min-w-0 flex-1 items-center gap-3 py-2 text-left"><Tile {...ROLE_LOOK[role]} /><TwoLines title={p.title} note={ROLES[role]} /></button>
            <PhoneButton item={p} />
          </li>
        )
      })}
    </ul>
  )
}
