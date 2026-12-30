'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useState } from 'react'
import { daysOfInvite, waysOut } from '@/lib/homeRules'
import { useHomes } from '@/lib/homes'
import { useStore } from '@/lib/store'
import { supabase } from '@/lib/supabase'
import { many } from '@/lib/text'
import type { Member } from '@/lib/types'
import { usePush } from '@/lib/usePush'
import { Avatar } from '@/components/Avatar'
import { Icon } from '@/components/Icon'
import { Menu, MenuItem, MenuLine } from '@/components/Menu'
import { HouseBanner } from '@/components/homes/House3D'
import { HomeForm } from '@/components/homes/HomeForm'
import { DeleteHomeSheet, InviteSheet, LeaveSheet, PersonSheet } from '@/components/profile/PeopleSheets'
import { BackLink, TwoLines } from '@/components/ui'

type Invite = { id: string; email: string | null; expires_at: string; guest: string | null; guest_name: string | null; guest_avatar: string | null }

/** Who is in the household and who is invited. Owners decide about both. */
function People() {
  const { home, me, version, ask, say, reload } = useHomes()
  const { data, refresh } = useStore()
  const { push, flip, on } = usePush()
  const params = useSearchParams()
  const [invites, setInvites] = useState<Invite[]>([])
  const [person, setPerson] = useState<Member | null>(null)
  const [sheet, setSheet] = useState<'invite' | 'leave' | 'delete' | 'edit' | null>(params.has('pokani') ? 'invite' : null)

  const load = useCallback(async () => {
    // Only owners get any.
    const { data: rows } = await supabase.from('member_invites').select('id, email, expires_at, guest, guest_name, guest_avatar').gt('expires_at', new Date().toISOString()).order('created_at')
    if (rows) setInvites(rows)
  }, [])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set only after the request finishes
    void load()
  }, [load, version])
  if (!home) return null

  const owner = home.role === 'owner'
  const others = data.members.filter((m) => m.user_id !== me)
  const people = [...data.members].sort((a, b) => Number(b.role === 'owner') - Number(a.role === 'owner'))
  const again = () => void Promise.all([load(), refresh(), reload()])
  const answer = async (invite: string, yes: boolean, name: string) => {
    if (await ask('answer_guest', { invite, yes })) say(yes ? `${name} вече е в „${home.name}“.` : 'Отказано. Линкът вече не работи.')
    again()
  }
  const stop = async (invite: string) => {
    if (await ask('stop_invite', { invite })) say('Поканата е спряна.')
    again()
  }
  const leave = () => setSheet(waysOut(data.members, me) === 'delete' ? 'delete' : 'leave')
  const mute = async () => {
    const next = await flip()
    if (next) say(next.tasks ? 'Известията са пуснати.' : `Няма да получаваш известия за „${home.name}“ на този телефон.`)
  }

  if (sheet === 'edit')
    return (
      <HomeForm
        start={home}
        title="Име и картинка"
        label="Запиши"
        onBack={() => setSheet(null)}
        save={async ({ name, kind, hue }) => {
          if (!(await ask('edit_home', { home: home.id, home_name: name, home_kind: kind, home_hue: hue }))) return false
          await reload()
          setSheet(null)
          return true
        }}
      />
    )
  return (
    <main className="page focused">
      <header className="flex items-center gap-3">
        <BackLink href="/profil" label="Назад към Профил" />
        <h1 className="min-w-0 flex-1 text-[26px]! leading-8! break-words">{home.name}</h1>
        <Menu label="Още" width="300px" className="press grid size-12 place-items-center rounded-2xl bg-white" button={() => <Icon name="dots" weight={3.4} />}>
          {(close) => {
            const go = (act: () => void) => () => { close(); act() }
            return (
              <>
                {owner && <MenuItem icon="pencil" onClick={go(() => setSheet('edit'))}>Смени името и картинката</MenuItem>}
                {push?.phone === 'ready' && <MenuItem icon="bell" onClick={go(() => void mute())}>{on ? 'Спри известията оттук' : 'Пусни известията оттук'}</MenuItem>}
                {(owner || push?.phone === 'ready') && <MenuLine />}
                {others.length > 0 && <MenuItem icon="door" onClick={go(leave)}>Напусни домакинството</MenuItem>}
                {owner && <button onClick={go(() => setSheet('delete'))} className="press flex min-h-13 w-full items-center gap-3 rounded-2xl px-3 text-left font-extrabold text-late"><Icon name="trash" size={22} />Изтрий домакинството</button>}
              </>
            )
          }}
        </Menu>
      </header>
      <HouseBanner kind={home.kind} hue={home.hue} height={170} className="mt-4 rounded-[24px]" />

      {invites.filter((i) => i.guest).map((i) => (
        <section key={i.id} className="card mt-4 grid gap-3 p-4 outline-3 -outline-offset-3 outline-sun">
          <div className="flex items-center gap-3">
            <Avatar member={{ user_id: i.guest!, name: i.guest_name ?? '?', avatar_url: i.guest_avatar ?? '' }} size={44} />
            <TwoLines title={`${i.guest_name} иска да влезе`} note="Дойде с линк за покана" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button onClick={() => void answer(i.id, false, '')} className="press h-12 rounded-2xl bg-ground font-extrabold">Откажи</button>
            <button onClick={() => void answer(i.id, true, i.guest_name ?? '')} className="press h-12 rounded-2xl bg-sun font-extrabold">Пусни</button>
          </div>
        </section>
      ))}

      <ul className="card mt-4 py-2 pr-2 pl-4">
        {people.map((m) => (
          <li key={m.user_id} className="flex min-h-[62px] items-center gap-3">
            <Avatar member={m} size={42} />
            <TwoLines title={m.user_id === me ? `${m.name} (аз)` : m.name} note={m.role === 'owner' ? 'Стопанин' : 'Член'} />
            {owner && m.user_id !== me && <button aria-label={`Още за ${m.name}`} onClick={() => setPerson(m)} className="press grid size-11 shrink-0 place-items-center rounded-2xl text-soft"><Icon name="dots" weight={3.4} /></button>}
          </li>
        ))}
        {invites.filter((i) => !i.guest).map((i) => (
          <li key={i.id} className="flex min-h-[62px] items-center gap-3">
            <span className="size-[42px] shrink-0 rounded-full border-[2.5px] border-dashed border-edge" />
            <TwoLines title={<span className="text-[16px] break-all">{i.email ?? 'Линк за един човек'}</span>} note={`Чака още ${many(daysOfInvite(i.expires_at), 'ден', 'дни')}`} />
            <button onClick={() => void stop(i.id)} className="press h-11 shrink-0 px-3 font-extrabold text-soft">Спри</button>
          </li>
        ))}
      </ul>
      <p className="note mt-4 flex gap-2.5 px-1.5"><Icon name="shield" size={22} className="shrink-0 text-pine" />Задачите, пазарът, сметките и документите тук се виждат само от тези хора.</p>

      {owner && <div className="foot"><button onClick={() => setSheet('invite')} className="main-btn">Покани човек</button></div>}
      {sheet === 'invite' && owner && <InviteSheet home={home} onClose={() => setSheet(null)} onDone={again} />}
      {sheet === 'leave' && <LeaveSheet home={home} heirs={waysOut(data.members, me) === 'heir' ? others : []} onClose={() => setSheet(null)} />}
      {sheet === 'delete' && owner && <DeleteHomeSheet home={home} others={others} onClose={() => setSheet(null)} />}
      {person && <PersonSheet home={home} person={person} onClose={() => setPerson(null)} onDone={again} />}
    </main>
  )
}

export default function PeoplePage() {
  return <Suspense><People /></Suspense>
}
