'use client'

import { useState } from 'react'
import type { Person } from '@/lib/homeRules'
import { useHomes } from '@/lib/homes'
import { useStore } from '@/lib/store'

export function Avatar({ member, size = 34 }: { member: Person; size?: number }) {
  const { me } = useHomes()
  const [broken, setBroken] = useState('')
  const url = member.avatar_url
  const mine = member.user_id === me
  return url && broken !== url ? (
    // eslint-disable-next-line @next/next/no-img-element -- tiny Google-hosted picture, already the right size
    <img src={url} alt={mine ? 'Аз' : member.name} title={member.name} width={size} height={size} referrerPolicy="no-referrer" onError={() => setBroken(url)} className="shrink-0 rounded-full bg-line object-cover" style={{ width: size, height: size }} />
  ) : (
    <span role="img" aria-label={mine ? 'Аз' : member.name} title={member.name} className={`grid shrink-0 place-items-center rounded-full font-black ${mine ? 'bg-sky-tint text-sky-ink' : 'bg-coral-tint text-coral-ink'}`} style={{ width: size, height: size, fontSize: size * 0.44 }}>
      {member.name.charAt(0).toUpperCase()}
    </span>
  )
}

/** One picture for one person; overlapping pictures when the task is for both. */
export function Assignee({ id, size = 34 }: { id: string | null; size?: number }) {
  const { data } = useStore()
  const people = id ? data.members.filter((m) => m.user_id === id) : data.members
  return (
    <span className="flex shrink-0 -space-x-2.5">
      {people.map((m) => (
        <span key={m.user_id} className="rounded-full ring-2 ring-white"><Avatar member={m} size={size} /></span>
      ))}
    </span>
  )
}
