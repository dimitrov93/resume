'use client'

import { useState } from 'react'
import { HUES } from '@/lib/homeRules'
import { signOut, useHomes } from '@/lib/homes'
import { Avatar } from '@/components/Avatar'
import { WaitSheet } from './FriendSheet'
import { House3D, type Look } from './House3D'

/** A big picture with a few words and what to do next; for the moments without a household. */
function Moment({ kind, hue, children }: Look & { children: React.ReactNode }) {
  return (
    <main className="page-in flex min-h-dvh flex-col" style={{ background: HUES[hue].soft }}>
      <div className="mx-auto w-[min(400px,100%,52dvh)] pt-[env(safe-area-inset-top)]"><House3D kind={kind} hue={hue} /></div>
      <div className="relative -mt-6 flex flex-1 flex-col rounded-t-[34px] bg-ground">
        <div className="mx-auto flex w-full max-w-[520px] flex-1 flex-col gap-3 px-6 pt-7" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}>{children}</div>
      </div>
    </main>
  )
}
const Other = () => {
  const { me } = useHomes()
  return <button onClick={() => void signOut(me)} className="press h-11 font-extrabold text-soft">Влез с друг профил</button>
}

/** Nobody has invited me and I have none. */
export function NoHome({ onNew }: { onNew: () => void }) {
  const { mine } = useHomes()
  const [waits, setWaits] = useState(false)
  return (
    <Moment kind="empty" hue="pine">
      <h1 className="text-[32px]! leading-[37px]! break-words">{mine?.name}, къде живееш?</h1>
      <p className="text-soft">Още нямаш домакинство. Направи свое и покани хората, с които живееш.</p>
      <button onClick={onNew} className="main-btn mt-1.5">Създай домакинство</button>
      <button onClick={() => setWaits(true)} className="soft-btn h-[50px]">Чакам покана от друг</button>
      <Other />
      {waits && <WaitSheet onClose={() => setWaits(false)} />}
    </Moment>
  )
}

/** The link of an invitation that does not open a household right now, and why. */
export function LinkNotice() {
  const { mine, me, link, clearLink } = useHomes()
  if (!link) return null
  const by = link.by ?? 'Стопанинът'
  const [title, text] = {
    waiting: [`${by} трябва да те пусне`, `Помолихме за теб. Щом те пусне, „${link.name}“ ще се появи тук само.`],
    wrong: ['Поканата е за друг Gmail', `${link.by ? `${link.by} кани` : 'Поканата е за'} ${link.mail}. Влез с него или помоли да поканят този, с който си сега.`],
    over: ['Поканата вече не важи', 'Поканите важат 7 дни и са за един човек, а тази е стара, спряна или вече ползвана. Поискай нова.'],
    mine: ['', ''],
    in: ['', ''],
  }[link.is]
  return (
    <Moment kind={link.kind ?? 'house'} hue={link.hue ?? 'sky'}>
      <h1 className="text-[32px]! leading-[37px]!">{title}</h1>
      <p className="text-soft">{text}</p>
      {mine && (
        <div className="flex items-center gap-3 rounded-[18px] bg-white px-4 py-2.5">
          <Avatar member={{ user_id: me, name: mine.name, avatar_url: mine.avatar_url }} size={40} />
          <div className="min-w-0"><p className="note">Влизаш с</p><p className="font-extrabold break-all">{mine.email}</p></div>
        </div>
      )}
      <div className="flex-1" />
      <button onClick={clearLink} className="main-btn">Добре</button>
      <Other />
    </Moment>
  )
}
