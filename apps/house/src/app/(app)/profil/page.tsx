'use client'

import { Install } from '@/components/app/Install'
import { Avatar } from '@/components/Avatar'
import { AiLeft } from '@/components/profile/AiLeft'
import { ExpiryRules } from '@/components/profile/ExpiryRules'
import { People } from '@/components/profile/People'
import { PushSwitches } from '@/components/profile/PushSwitches'
import { useStore } from '@/lib/store'
import { supabase } from '@/lib/supabase'

export default function ProfilePage() {
  const { data, me, email } = useStore()
  const member = data.members.find((m) => m.user_id === me)
  return (
    <main className="page">
      <h1 className="mx-1">Профил</h1>
      {member && (
        <div className="mx-1 mt-5 flex items-center gap-4">
          <Avatar member={member} size={64} />
          <div className="min-w-0">
            <p className="text-[22px] leading-7 font-black break-words">{member.name}</p>
            <p className="note break-all">{email}</p>
          </div>
        </div>
      )}
      <Install />
      <h2 className="mx-1 mt-6 mb-2">AI помощник</h2>
      <AiLeft />
      <h2 className="mx-1 mt-6 mb-2">Известия</h2>
      <PushSwitches />
      <ExpiryRules />
      <People />
      <button onClick={() => void supabase.auth.signOut({ scope: 'local' })} className="mt-6 ml-1 h-11 font-extrabold text-soft">Излез от профила</button>
    </main>
  )
}
