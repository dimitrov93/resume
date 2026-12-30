'use client'

import { useEffect, useState } from 'react'
import { remindedMembers } from '@/lib/push'
import { useStore } from '@/lib/store'
import { usePush } from '@/lib/usePush'

const PROBLEMS = {
  blocked: 'Известията са спрени от този телефон. Пусни ги за „Вкъщи“ в настройките му.',
  install: 'На iPhone напомня само приложението от началния екран. Отвори го от иконката.',
  none: 'Този браузър не може да получава известия, но телефоните ви ще напомнят.',
}

type Phone = ReturnType<typeof usePush>
export const isForMe = (assignee: string | null, me: string) => assignee === null || assignee === me

/** What can stop the reminders from coming, and the switch for this phone. `assignees` are the people they are for. */
export function PhoneNotes({ assignees, phone: { push, busy, flip } }: { assignees: (string | null)[]; phone: Phone }) {
  const { data, me } = useStore()
  const [reminded, setReminded] = useState<string[] | null>(null)
  useEffect(() => void remindedMembers().then(setReminded), [])
  const forMe = assignees.some((a) => isForMe(a, me))
  const silent = data.members.filter((m) => m.user_id !== me && assignees.some((a) => isForMe(a, m.user_id)) && reminded && !reminded.includes(m.user_id))
  return (
    <>
      {forMe && push && push.phone !== 'ready' && <p className="note">{PROBLEMS[push.phone]}</p>}
      {silent.map((m) => <p key={m.user_id} className="note">{m.name} още не получава напомняния. Включват се от Профил на другия телефон.</p>)}
      {forMe && push?.phone === 'ready' && !push.tasks && (
        <p className="note flex items-center justify-between gap-3">
          Известията на този телефон са изключени.
          <button type="button" disabled={busy} onClick={() => void flip('tasks')} className="soft-btn h-11 shrink-0 px-4 text-[16px]">Включи</button>
        </p>
      )}
    </>
  )
}
