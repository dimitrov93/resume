'use client'

import { useEffect, useState } from 'react'
import { remindedMembers } from '@/lib/push'
import { isPast, nextHour } from '@/lib/remind'
import { useStore } from '@/lib/store'
import { usePush } from '@/lib/usePush'
import { Icon } from '@/components/Icon'

const MOST = 6
const PROBLEMS = {
  blocked: 'Известията са спрени от този телефон. Пусни ги за „Вкъщи“ в настройките му.',
  install: 'На iPhone напомня само приложението от началния екран. Отвори го от иконката.',
  none: 'Този браузър не може да получава известия, но телефоните ви ще напомнят.',
}

/** The hours at which the phone rings for a task. `due` is the day; `assignee` is null when it is for both. */
export function Reminders({ hours, due, assignee, onChange }: { hours: string[]; due: string; assignee: string | null; onChange: (hours: string[]) => void }) {
  const { data, me } = useStore()
  const { push, busy, flip } = usePush()
  const [reminded, setReminded] = useState<string[] | null>(null)
  useEffect(() => void remindedMembers().then(setReminded), [])

  const forMe = assignee === null || assignee === me
  const off = forMe && push?.phone === 'ready' && !push.tasks
  const add = () => {
    onChange([...hours, nextHour(due, hours)])
    // The phone asks for permission only right after a tap.
    if (off) void flip('tasks')
  }
  const silent = data.members.filter((m) => m.user_id !== me && (assignee === null || assignee === m.user_id) && reminded && !reminded.includes(m.user_id))
  const notes = [
    hours.some((h) => h && isPast(due, h)) && 'Избрал си час, който вече мина. За него няма да има напомняне.',
    forMe && push && push.phone !== 'ready' && PROBLEMS[push.phone],
    ...silent.map((m) => `${m.name} още не получава напомняния. Включват се от Профил на другия телефон.`),
  ].filter(Boolean)

  return (
    <div role="group" aria-label="Напомняне" className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        {hours.map((hour, i) => (
          <span key={i} className="pop flex h-11 items-center rounded-2xl bg-honey-tint pl-3 text-honey-ink outline-sun has-[input:focus]:outline-3">
            <Icon name="bell" size={20} weight={2.6} />
            <input
              type="time"
              required
              aria-label={`Час за напомняне ${i + 1}`}
              value={hour}
              onChange={(e) => onChange(hours.map((h, n) => (n === i ? e.target.value : h)))}
              className="hour h-11 pl-2 text-[17px] font-black"
            />
            <button type="button" aria-label={`Махни напомнянето в ${hour}`} onClick={() => onChange(hours.filter((_, n) => n !== i))} className="press grid size-11 place-items-center">
              <Icon name="close" size={16} weight={3} />
            </button>
          </span>
        ))}
        {hours.length < MOST && (
          <button type="button" onClick={add} className="soft-btn flex h-11 items-center gap-2 px-3.5 text-[16px]">
            <Icon name={hours.length ? 'plus' : 'bell'} size={20} weight={2.6} />
            {hours.length ? 'Още един час' : 'Напомни ми'}
          </button>
        )}
      </div>
      {hours.length > 0 && (
        <>
          {notes.map((note) => <p key={String(note)} className="note">{note}</p>)}
          {off && (
            <p className="note flex items-center justify-between gap-3">
              Известията на този телефон са изключени.
              <button type="button" disabled={busy} onClick={() => void flip('tasks')} className="soft-btn h-11 shrink-0 px-4 text-[16px]">Включи</button>
            </p>
          )}
        </>
      )}
    </div>
  )
}
