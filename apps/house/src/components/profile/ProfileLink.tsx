'use client'

import Link from 'next/link'
import { Avatar } from '@/components/Avatar'
import { useStore } from '@/lib/store'

/** My picture at the top right; opens "Профил". */
export function ProfileLink() {
  const { data, me } = useStore()
  const member = data.members.find((m) => m.user_id === me)
  if (!member) return null
  return (
    <Link href="/profil" aria-label="Профил" className="press grid size-13 shrink-0 place-items-center rounded-full bg-white">
      <Avatar member={member} size={44} />
    </Link>
  )
}
