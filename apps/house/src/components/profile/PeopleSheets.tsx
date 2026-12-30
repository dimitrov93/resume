'use client'

import { useState } from 'react'
import { sameName, type Home } from '@/lib/homeRules'
import { useHomes } from '@/lib/homes'
import { inviteUrl, share } from '@/lib/share'
import type { Member } from '@/lib/types'
import { Avatar } from '@/components/Avatar'
import { Icon } from '@/components/Icon'
import { MenuItem } from '@/components/Menu'
import { Field, Sheet } from '@/components/ui'

const Close = ({ label }: { label: string }) => <form method="dialog"><button className="h-11 w-full font-extrabold text-soft">{label}</button></form>

/** Asks for the Gmail, or gives a link for one person when it is not known; then the link to send. */
export function InviteSheet({ home, onClose, onDone }: { home: Home; onClose: () => void; onDone: () => void }) {
  const { ask, say } = useHomes()
  const [mail, setMail] = useState('')
  const [busy, setBusy] = useState(false)
  const [made, setMade] = useState<{ code: string; mail: string | null } | null>(null)
  const invite = async (to: string | null) => {
    if (busy) return
    setBusy(true)
    const done = await ask<{ code: string }>('invite', { home: home.id, mail: to })
    setBusy(false)
    if (!done) return
    setMade({ code: done.answer.code, mail: to })
    onDone()
  }
  const send = (code: string) => share(`Покана за „${home.name}“ във „Вкъщи“`, inviteUrl(code), say)
  if (made)
    return (
      <Sheet title={made.mail ? 'Поканата е готова' : 'Линк за един човек'} onClose={onClose}>
        <div className="grid gap-4">
          {made.mail
            ? <p><b className="font-black break-all">{made.mail}</b> ще я види веднага след вход. Прати и линка.</p>
            : <p>Прати го, където си пишете. Който го отвори, чака, докато ти не го пуснеш.</p>}
          <button className="main-btn" onClick={() => void send(made.code)}>Прати линка</button>
          <p className="note text-center">Важи 7 дни{made.mail ? '' : ' и само за един човек'}.</p>
          <Close label="Готово" />
        </div>
      </Sheet>
    )
  return (
    <Sheet title={`Покани в „${home.name}“`} onClose={onClose}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void invite(mail.trim().toLowerCase()) }}>
        <Field label="Gmail на човека" type="email" inputMode="email" required placeholder="име@gmail.com" value={mail} onChange={(e) => setMail(e.target.value)} />
        <p className="note">Влиза само този Gmail, дори поканата да стигне до друг. Ще вижда всичко в домакинството.</p>
        <button disabled={busy} className="main-btn">Покани</button>
        <button type="button" disabled={busy} onClick={() => void invite(null)} className="h-11 font-extrabold text-soft">Не знам имейла</button>
      </form>
    </Sheet>
  )
}

/** What an owner can do about another person. */
export function PersonSheet({ home, person, onClose, onDone }: { home: Home; person: Member; onClose: () => void; onDone: () => void }) {
  const { ask, say } = useHomes()
  const change = async (new_role: Member['role'] | null, text: string) => {
    if (!(await ask('set_person', { home: home.id, person: person.user_id, new_role }))) return
    say(text)
    onDone()
    onClose()
  }
  const remove = () => confirm(`Да премахна ли ${person.name}? Веднага спира да вижда всичко тук.`) && void change(null, `${person.name} вече не вижда нищо от „${home.name}“.`)
  return (
    <Sheet title={person.name} onClose={onClose}>
      {person.role === 'member'
        ? <MenuItem icon="key" onClick={() => void change('owner', `${person.name} вече е стопанин.`)}>Направи и този човек стопанин</MenuItem>
        : <MenuItem icon="key" onClick={() => void change('member', `${person.name} вече е член.`)}>Направи обикновен член</MenuItem>}
      <button onClick={remove} className="press flex min-h-13 w-full items-center gap-3 rounded-2xl px-3 text-left font-extrabold text-late"><Icon name="trash" size={22} />Премахни от домакинството</button>
      <p className="note mt-3 px-3">Стопаните канят и премахват хора. Всичко останало го правят всички.</p>
    </Sheet>
  )
}

/** Leaving; the only owner first says who comes after. */
export function LeaveSheet({ home, heirs, onClose }: { home: Home; /** Empty when there is another owner. */ heirs: Member[]; onClose: () => void }) {
  const { ask, say, showAll } = useHomes()
  const [heir, setHeir] = useState(heirs[0]?.user_id ?? null)
  const leave = async () => {
    if (!(await ask('leave_home', { home: home.id, heir }))) return
    say(`Вече не си в „${home.name}“.`)
    showAll()
  }
  return (
    <Sheet title={heirs.length ? 'Кой ще е стопанин?' : `Напускаш „${home.name}“`} onClose={onClose}>
      <div className="grid gap-4">
        {heirs.length > 0 && <p>Ти си единственият стопанин на „{home.name}“. Избери на кого да го оставиш.</p>}
        {heirs.length > 0 && (
          <div role="group" aria-label="Нов стопанин">
            {heirs.map((m) => (
              <button key={m.user_id} aria-pressed={m.user_id === heir} onClick={() => setHeir(m.user_id)} className="press flex min-h-[60px] w-full items-center gap-3 rounded-2xl px-3 text-left font-extrabold aria-pressed:bg-mist">
                <Avatar member={m} size={42} /><span className="min-w-0 flex-1 break-words">{m.name}</span>{m.user_id === heir && <Icon name="check" size={22} weight={3} className="text-pine" />}
              </button>
            ))}
          </div>
        )}
        <p>Повече няма да виждаш нищо от него. Всичко остава за другите, а твоите задачи стават за всички.</p>
        <button onClick={() => void leave()} className="main-btn">{heirs.length ? 'Предай и напусни' : 'Напусни'}</button>
        <Close label="Оставам" />
      </div>
    </Sheet>
  )
}

/** Deleting asks for the name, so it never happens by a wrong tap. */
export function DeleteHomeSheet({ home, others, onClose }: { home: Home; others: Member[]; onClose: () => void }) {
  const { ask, say, showAll } = useHomes()
  const [typed, setTyped] = useState('')
  const same = sameName(typed, home.name)
  const remove = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!same || !(await ask('delete_home', { home: home.id }))) return
    say(`„${home.name}“ е изтрито.`)
    showAll()
  }
  return (
    <Sheet title={`Изтриваш „${home.name}“`} onClose={onClose}>
      <form className="grid gap-4" onSubmit={(e) => void remove(e)}>
        <p>{others.length ? `Изчезва и за другите в него: ${others.map((m) => m.name).join(', ')}.` : 'Ти си единственият човек в него.'} До 30 дни можеш да го върнеш от екрана с домакинствата, после изчезва завинаги.</p>
        <Field label="Напиши името, за да потвърдиш" placeholder={home.name} value={typed} onChange={(e) => setTyped(e.target.value)} />
        <button disabled={!same} className="press h-14 rounded-[20px] bg-late text-[18px] font-black text-white transition-colors disabled:bg-chip disabled:text-soft">Изтрий</button>
      </form>
    </Sheet>
  )
}
