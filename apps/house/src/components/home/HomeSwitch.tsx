'use client'

import { useRouter } from 'next/navigation'
import { HUES, type Home } from '@/lib/homeRules'
import { useHomes } from '@/lib/homes'
import { Icon } from '@/components/Icon'
import { Menu, MenuItem, MenuLine } from '@/components/Menu'
import { HousePicture } from '@/components/homes/House3D'
import { todayText } from '@/components/homes/HomesScreen'

const Small = ({ home }: { home: Home }) => (
  <span className="grid h-11 w-[50px] shrink-0 place-items-center overflow-hidden rounded-[14px]" style={{ background: HUES[home.hue].soft }}>
    <HousePicture kind={home.kind} hue={home.hue} className="w-[54px]" />
  </span>
)

/** The house at the top of Начало: another household, its people, or all of them. */
export function HomeSwitch() {
  const { mine, home, open, showAll, reload } = useHomes()
  const router = useRouter()
  if (!mine || !home) return null
  return (
    <Menu
      label="Смени домакинството"
      width="min(284px, calc(100vw - 106px))"
      className="press flex h-[60px] items-center gap-1 rounded-[22px] bg-white pr-2.5 pl-1.5"
      button={(shown) => <><Small home={home} /><Icon name="down" size={18} weight={2.8} className={`text-soft transition-transform ${shown ? 'rotate-180' : ''}`} /></>}
    >
      {(close) => (
        <>
          {mine.homes.filter((h) => !h.deleted_at).map((h) => (
            <button key={h.id} aria-current={h.id === home.id || undefined} onClick={() => { close(); if (h.id !== home.id) { open(h.id); void reload() } }} className={`press flex min-h-14 w-full items-center gap-3 rounded-2xl px-2 py-1.5 text-left ${h.id === home.id ? 'bg-mist' : ''}`}>
              <Small home={h} />
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold break-words">{h.name}</span>
                {h.id !== home.id && <span className="note block">{todayText(h.today)}</span>}
              </span>
              {h.id === home.id && <Icon name="check" size={20} weight={3} className="shrink-0 text-pine" />}
            </button>
          ))}
          <MenuLine />
          <MenuItem icon="people" onClick={() => { close(); router.push('/profil/hora') }}>Хора и покани</MenuItem>
          <MenuItem icon="grid" onClick={() => { close(); showAll() }}>Всички домакинства</MenuItem>
        </>
      )}
    </Menu>
  )
}
