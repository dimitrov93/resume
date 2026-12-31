'use client'

import Link from 'next/link'
import { Install } from '@/components/app/Install'
import { Switch } from '@/components/app/ReminderSheet'
import { Avatar } from '@/components/Avatar'
import { Icon } from '@/components/Icon'
import { HousePicture } from '@/components/homes/House3D'
import { AiLeft } from '@/components/profile/AiLeft'
import { ExpiryRules } from '@/components/profile/ExpiryRules'
import { PushSwitches } from '@/components/profile/PushSwitches'
import { TwoLines } from '@/components/ui'
import { setAlive, useAlive } from '@/lib/aliveOn'
import { HUES } from '@/lib/homeRules'
import { signOut, useHomes } from '@/lib/homes'

export default function ProfilePage() {
  const { me, mine, home, showAll } = useHomes()
  const alive = useAlive()
  if (!mine || !home) return null
  return (
    <main className="page">
      <h1 className="mx-1">Профил</h1>
      <div className="mx-1 mt-5 flex items-center gap-4">
        <Avatar member={{ user_id: me, name: mine.name, avatar_url: mine.avatar_url }} size={64} />
        <div className="min-w-0">
          <p className="text-[22px] leading-7 font-black break-words">{mine.name}</p>
          <p className="note break-all">{mine.email}</p>
        </div>
      </div>
      <Link href="/profil/hora" className="card press mt-5 flex items-center gap-3 py-2.5 pr-4 pl-2.5">
        <span className="grid h-14 w-16 shrink-0 place-items-center overflow-hidden rounded-[18px]" style={{ background: HUES[home.hue].soft }}><HousePicture kind={home.kind} hue={home.hue} className="w-[68px]" /></span>
        <TwoLines title={home.name} note="Хора и покани" />
        <span className="flex shrink-0 -space-x-2">{home.people.slice(0, 4).map((p) => <span key={p.user_id} className="rounded-full ring-2 ring-white"><Avatar member={p} size={30} /></span>)}</span>
      </Link>
      <button onClick={showAll} className="soft-btn mt-2.5 flex h-12 w-full items-center justify-center gap-2"><Icon name="grid" size={20} />Всички домакинства</button>
      <Install />
      <h2 className="mx-1 mt-6 mb-2">Начало</h2>
      <button role="switch" aria-checked={alive} onClick={() => setAlive(!alive)} className="card press flex min-h-[72px] w-full items-center gap-3 px-4 py-3 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-black">Жива 3D къща</span>
          <span className="note block">Светва, докато отмяташ. Важи за този телефон.</span>
        </span>
        <Switch on={alive} />
      </button>
      <h2 className="mx-1 mt-6 mb-2">AI помощник</h2>
      <AiLeft />
      <h2 className="mx-1 mt-6 mb-2">Известия</h2>
      <PushSwitches />
      <ExpiryRules />
      <button onClick={() => void signOut(me)} className="mt-6 ml-1 h-11 font-extrabold text-soft">Излез от профила</button>
    </main>
  )
}
