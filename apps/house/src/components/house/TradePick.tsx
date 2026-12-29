'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Menu } from '@/components/Menu'
import { TRADES, tradeOf } from '@/components/house/trades'
import { Tile } from '@/components/ui'
import { keysOf } from '@/lib/text'
import type { Note, Trade } from '@/lib/types'

const Kind = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className="press relative flex min-w-0 flex-col items-center gap-1 rounded-[20px] py-2 text-[15px] leading-[18px] font-extrabold aria-pressed:bg-mist">{children}</button>
)
const Kinds = ({ value, onPick, count }: { value: Trade | null; onPick: (trade: Trade) => void; count?: (trade: Trade) => number }) =>
  keysOf(TRADES).map((id) => {
    const n = count?.(id) ?? 0
    return (
      <Kind key={id} on={id === value} onClick={() => onPick(id)}>
        <Tile icon={TRADES[id].icon} tint={TRADES[id].tint} />
        {TRADES[id].label}
        {n > 0 && <span className="absolute top-1 left-[calc(50%+12px)] grid h-[22px] min-w-[22px] place-items-center rounded-full bg-pine px-1 text-[14px] text-white tabular-nums">{n}</span>}
      </Kind>
    )
  })

const Arrow = ({ open }: { open: boolean }) => <Icon name="down" size={18} weight={3} className={`shrink-0 text-pine transition-transform ${open ? 'rotate-180' : ''}`} />

/** Which kind of repairers to show, with how many there are of each. */
export function TradeMenu({ people, value, onPick }: { people: Note[]; value: Trade | null; onPick: (trade: Trade | null) => void }) {
  const name = value ? TRADES[value].label : 'Всички'
  return (
    <Menu
      up
      width="330px"
      label={`Вид майстор: ${name}`}
      className="press flex h-12 max-w-full items-center gap-1.5 rounded-2xl bg-white pr-3 pl-4 text-[16px] font-extrabold"
      button={(open) => <><span className="truncate">{name}</span><Arrow open={open} /></>}
    >
      {(close) => {
        const pick = (trade: Trade | null) => {
          close()
          onPick(trade)
        }
        return (
          <div className="grid grid-cols-3 gap-1">
            <Kind on={!value} onClick={() => pick(null)}><Tile icon="menu" tint="bg-mist text-pine" />Всички</Kind>
            <Kinds value={value} onPick={pick} count={(id) => people.filter((n) => tradeOf(n) === id).length} />
          </div>
        )
      }}
    </Menu>
  )
}

/** The kind of one repairer. It opens in the form itself, because a sheet would cut a floating menu. */
export function TradeField({ value, onPick }: { value: Trade | null; onPick: (trade: Trade) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="grid gap-1.5">
      <span className="text-[15px] font-extrabold">Вид майстор</span>
      <button type="button" aria-label={`Вид майстор: ${value ? TRADES[value].label : 'не е избран'}`} aria-expanded={open} onClick={() => setOpen(!open)} className="field flex items-center gap-2.5 text-left">
        {value && <Icon name={TRADES[value].icon} size={22} className="shrink-0 text-pine" />}
        <span className={`flex-1 ${value ? '' : 'text-soft'}`}>{value ? TRADES[value].label : 'Избери'}</span>
        <Arrow open={open} />
      </button>
      {open && <div className="menu grid origin-top grid-cols-3 gap-1 rounded-[20px] bg-ground p-1.5"><Kinds value={value} onPick={(trade) => { setOpen(false); onPick(trade) }} /></div>}
    </div>
  )
}
