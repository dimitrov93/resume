'use client'

import { useEffect, useRef, useState } from 'react'
import { daysToRestore, HUES, type HomeHue, type Person } from '@/lib/homeRules'
import { signOut, useHomes } from '@/lib/homes'
import { many } from '@/lib/text'
import { Avatar } from '@/components/Avatar'
import { Icon } from '@/components/Icon'
import { Menu, MenuItem } from '@/components/Menu'
import { FriendSheet } from './FriendSheet'
import { House3D, isStill, type Look } from './House3D'
import { fetchFilm, type Way } from './GoIn'
import { HomeForm } from './HomeForm'
import { LinkNotice, NoHome } from './NoHome'

type Card = Look & {
  id: string
  name: string
  text: string
  go: string
  act: () => void
  people?: Person[]
  hue: HomeHue
  gray?: boolean
  /** The quieter choice next to the button. */
  no?: { label: string; act: () => void }
}

export const todayText = (n: number) => (n ? `${many(n, 'задача', 'задачи')} за днес` : 'Нищо за днес')

/** Where every sign-in arrives: a card for each household, for each invitation, and one for a new household. */
export function HomesScreen({ coming, onEnter }: { /** The household that is being entered. */ coming?: string; onEnter: (way: Way) => void }) {
  const { mine, me, link, lost, clearLost, reload, ask, create, say } = useHomes()
  const [making, setMaking] = useState(false)
  const [friends, setFriends] = useState(false)
  const [at, setAt] = useState(0)
  const rail = useRef<HTMLDivElement>(null)
  const near = mine && [...mine.invites, ...mine.homes][at]
  const { kind, hue } = near ?? {}
  useEffect(() => {
    if (kind && hue) fetchFilm({ kind, hue })
  }, [kind, hue])
  if (!mine) return null
  if (making) return <HomeForm title="Ново домакинство" label="Създай" save={create} onBack={() => setMaking(false)} />
  if (link) return <LinkNotice />
  if (!mine.homes.length && !mine.invites.length && !lost) return <NoHome onNew={() => setMaking(true)} />

  const accept = async (invite: string, look: Omit<Way, 'id'>) => {
    const done = await ask<{ home: string }>('answer_invite', { invite, yes: true })
    await reload()
    if (!done) return
    say(`Вече си в „${look.name}“.`)
    onEnter({ ...look, id: done.answer.home })
  }
  const decline = async (invite: string) => {
    if (await ask('answer_invite', { invite, yes: false })) say('Поканата е отказана.')
    await reload()
  }
  const restore = async (home: string, name: string) => {
    if (await ask('restore_home', { home })) say(`„${name}“ е пак тук, с всичко в него.`)
    await reload()
  }
  const cards: Card[] = [
    ...mine.invites.map(({ id, name, kind, hue, by, waiting }): Card => waiting
      ? { id, name, kind, hue, text: `${by ?? 'Стопанинът'} трябва да те пусне. Щом стане, ще се отвори тук.`, go: 'Провери', act: () => void reload() }
      : { id, name, kind, hue, text: `${by ?? 'Някой'} те кани в това домакинство.`, go: 'Приеми', act: () => void accept(id, { name, kind, hue }), no: { label: 'Откажи', act: () => void decline(id) } }),
    ...mine.homes.map(({ id, name, kind, hue, people, today, deleted_at }): Card => deleted_at
      ? { id, name, kind, hue, gray: true, text: `Изтрито. Може да се върне още ${many(daysToRestore(deleted_at), 'ден', 'дни')}.`, go: 'Върни', act: () => void restore(id, name) }
      : { id, name, kind, hue, people, text: todayText(today), go: 'Влез', act: () => onEnter({ id, name, kind, hue }) }),
    { id: 'new', name: 'Още едно?', kind: 'empty', hue: 'honey', text: 'За вилата, за родителите или за друг дом.', go: 'Ново домакинство', act: () => setMaking(true) },
  ]
  const here = Math.min(at, cards.length - 1)
  const show = (i: number) => rail.current?.children[i]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: isStill() ? 'auto' : 'smooth' })
  const onScroll = () => {
    const el = rail.current!
    const step = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft
    const next = Math.round(el.scrollLeft / step)
    if (next !== at) setAt(next)
  }
  return (
    <main className="homes page-in flex min-h-dvh flex-col transition-colors duration-500" data-coming={coming ? '' : undefined} style={{ background: HUES[cards[here].hue].soft }}>
      <header className="mx-auto flex w-full max-w-[520px] items-center gap-3 pr-[18px] pl-6">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold break-words">Здравей, {mine.name}</p>
          <h1 className="text-[25px]! leading-[31px]!">{mine.homes.length || !mine.invites.length ? 'Твоите домакинства' : 'Имаш покана'}</h1>
        </div>
        <Menu label="Още" width="300px" className="press grid size-12 place-items-center rounded-2xl bg-white" button={() => <Icon name="dots" weight={3.4} />}>
          {(close) => (
            <>
              <MenuItem icon="home" onClick={() => { close(); setFriends(true) }}>Покани приятели със свое домакинство</MenuItem>
              <MenuItem icon="door" onClick={() => void signOut(me)}>Излез от профила</MenuItem>
            </>
          )}
        </Menu>
      </header>
      {lost && (
        <div className="mx-auto mt-3.5 w-full max-w-[520px] px-[18px]">
          <div className="card flex items-center gap-2 py-3 pr-2 pl-[18px] text-[16px] leading-[21px]">
            <p className="min-w-0 flex-1 break-words">Вече нямаш достъп до <b className="font-black">{lost}</b>. Нищо от него не е останало в телефона ти.</p>
            <button onClick={clearLost} className="press h-11 shrink-0 px-2 font-extrabold text-pine">Добре</button>
          </div>
        </div>
      )}
      <div ref={rail} data-rail onScroll={onScroll} className="homes-rail relative flex flex-1 items-center gap-2.5 overflow-x-auto overflow-y-hidden">
        {cards.map((c, i) => (
          <article key={c.id} data-chosen={coming === c.id || undefined} className="homes-card flex shrink-0 snap-center flex-col">
            <button type="button" tabIndex={-1} aria-hidden onClick={i === here ? c.act : () => show(i)} className={`homes-house relative block ${c.gray ? 'opacity-60 grayscale' : ''}`}>
              <span className="homes-glow absolute inset-[12%] rounded-full bg-white/40" />
              <House3D kind={c.kind} hue={c.hue} still={Math.abs(i - here) > 1} facing={coming === c.id} />
            </button>
            <div className="homes-text relative -mt-8 flex min-h-[222px] flex-col rounded-[34px] bg-white p-5 shadow-[0_16px_30px_rgb(18_48_43/0.14)]">
              <h2 className="text-[28px]! leading-[34px]! break-words">{c.name}</h2>
              <p className="mt-0.5 text-soft">{c.text}</p>
              <div className="flex flex-1 items-center gap-1.5 py-3">
                {c.people?.slice(0, 7).map((p) => <Avatar key={p.user_id} member={p} size={34} />)}
              </div>
              <div className="flex gap-2">
                <button onClick={c.act} className="main-btn flex-1">{c.go}</button>
                {c.no && <button onClick={c.no.act} className="press h-14 px-3 font-extrabold text-soft">{c.no.label}</button>}
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="homes-dots flex justify-center" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
        {cards.map((c, i) => (
          <button key={c.id} aria-label={c.name} aria-current={i === here || undefined} onClick={() => show(i)} className="grid h-11 min-w-6 place-items-center px-[5px]">
            <span className={`block h-[9px] rounded-full bg-ink transition-[width] duration-250 ${i === here ? 'w-[26px]' : 'w-[9px] opacity-30'}`} />
          </button>
        ))}
      </div>
      {friends && <FriendSheet onClose={() => setFriends(false)} />}
    </main>
  )
}
