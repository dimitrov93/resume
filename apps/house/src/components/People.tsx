'use client'

import { useCallback, useEffect, useState } from 'react'
import { useStore } from '@/lib/store'
import { supabase } from '@/lib/supabase'
import { Avatar } from './Avatar'
import { Field } from './ui'

/** Who has access, and inviting the other person by their Gmail address. */
export function People() {
  const { data, me, say } = useStore()
  const [invites, setInvites] = useState<string[]>([])
  const [email, setEmail] = useState('')

  const load = useCallback(async () => {
    const { data: rows } = await supabase.from('member_invites').select('email').order('created_at')
    if (rows) setInvites(rows.map((r) => r.email as string))
  }, [])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set only after the request finishes
    void load()
  }, [load])

  const invite = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = email.trim().toLowerCase()
    const { error } = await supabase.from('member_invites').insert({ email: clean })
    if (error) return say(error.code === '23505' ? 'Този имейл вече е добавен.' : 'Не се записа. Провери имейла и връзката.')
    setEmail('')
    say('Готово. Вече може да влезе с този Gmail.')
    await load()
  }
  return (
    <section>
      <h2 className="mx-1 mt-6 mb-2">Хора</h2>
      <div className="rounded-[24px] bg-white p-4">
        <ul className="grid gap-3">
          {data.members.map((m) => (
            <li key={m.user_id} className="flex items-center gap-3 font-extrabold"><Avatar member={m} size={40} />{m.name}{m.user_id === me && ' (аз)'}</li>
          ))}
        </ul>
        {data.members.length < 2 && (
          <form onSubmit={invite} className="mt-4 grid gap-3">
            <Field label="Добави човек с Gmail" type="email" required placeholder="име@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button className="press h-12 rounded-2xl bg-pine font-extrabold text-white">Добави</button>
          </form>
        )}
        {invites.length > data.members.length && <p className="mt-3 text-[15px] leading-5 break-words text-soft">С достъп: {invites.join(', ')}</p>}
      </div>
    </section>
  )
}
