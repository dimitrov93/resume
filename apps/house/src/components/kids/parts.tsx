'use client'

import { Avatar } from '@/components/Avatar'
import { Face } from '@/components/kids/KidPicture'
import { Icon, type IconName } from '@/components/Icon'
import { cap } from '@/lib/text'
import { useStore } from '@/lib/store'
import type { KidItem } from '@/lib/types'
import { useWho } from '@/lib/useKids'

/** What the sheets and pages of the children share. */

const CHOICE = 'press flex min-h-[80px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-[20px] bg-chip px-1 py-2 text-center text-[15px] leading-[18px] font-extrabold aria-pressed:bg-mist aria-pressed:ring-3 aria-pressed:ring-pine aria-pressed:ring-inset'
export const Group = ({ label, className = '', children }: { label: string; className?: string; children: React.ReactNode }) => (
  <div role="group" aria-label={label} className="grid gap-1.5">
    <span className="text-[15px] font-extrabold">{label}</span>
    <div className={className}>{children}</div>
  </div>
)

/** Which child it is for; asks nothing when there is only one. */
export function KidPick({ value, onPick, all }: { value: string | null; onPick: (id: string | null) => void; /** Can be for all of them. */ all?: boolean }) {
  const { kids } = useStore().data
  if (kids.length < 2) return null
  return (
    <Group label="За кого" className="grid grid-cols-[repeat(auto-fit,minmax(88px,1fr))] gap-2">
      {kids.map((k) => <button key={k.id} type="button" aria-pressed={value === k.id} onClick={() => onPick(k.id)} className={CHOICE}><Face kid={k} /><span className="w-full truncate">{k.name}</span></button>)}
      {all && <button type="button" aria-pressed={value === null} onClick={() => onPick(null)} className={CHOICE}><span className="flex -space-x-4">{kids.slice(0, 2).map((k) => <span key={k.id} className="rounded-full bg-white"><Face kid={k} size={40} /></span>)}</span>За всички</button>}
    </Group>
  )
}

/** Who can take a child: the household, the relatives and sitters from the contacts, or nobody. */
export function WhoPick({ label, value, onPick, nobody = 'Без нас' }: { label: string; value: string; onPick: (who: string) => void; nobody?: string }) {
  const { data, me } = useStore()
  const helpers = data.kid_items.filter((i) => i.kind === 'person' && (i.data.role === 'family' || i.data.role === 'sitter'))
  return (
    <Group label={label} className="grid grid-cols-[repeat(auto-fit,minmax(74px,1fr))] gap-2">
      {data.members.map((m) => <button key={m.user_id} type="button" aria-pressed={value === m.user_id} onClick={() => onPick(m.user_id)} className={CHOICE}><Avatar member={m} size={38} /><span className="w-full truncate">{m.user_id === me ? 'Аз' : m.name}</span></button>)}
      {helpers.map((h) => <button key={h.id} type="button" aria-pressed={value === h.id} onClick={() => onPick(h.id)} className={CHOICE}><Letter name={h.title} size={38} /><span className="w-full truncate">{h.title}</span></button>)}
      <button type="button" aria-pressed={!value} onClick={() => onPick('')} className={CHOICE}><span className="grid size-[38px] place-items-center rounded-full bg-white text-soft"><Icon name="minus" size={20} /></span>{nobody}</button>
    </Group>
  )
}
const Letter = ({ name, size }: { name: string; size: number }) => <span className="grid shrink-0 place-items-center rounded-full bg-honey font-black text-honey-ink" style={{ width: size, height: size, fontSize: size * 0.44 }}>{name.charAt(0).toUpperCase()}</span>

/** The pictures of who takes and who brings back. */
export function WhoPictures({ ids }: { ids: string[] }) {
  const { data } = useStore()
  const name = useWho()
  return (
    <span aria-hidden className="flex shrink-0 -space-x-2.5">
      {[...new Set(ids)].filter((id) => name(id)).map((id) => {
        const member = data.members.find((m) => m.user_id === id)
        return <span key={id} className="rounded-full ring-2 ring-white">{member ? <Avatar member={member} size={32} /> : <Letter name={name(id)} size={32} />}</span>
      })}
    </span>
  )
}

export function Dropdown({ label, value, options, onPick }: { label: string; value: string; options: { value: string; label: string }[]; onPick: (value: string) => void }) {
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="text-[15px] font-extrabold">{label}</span>
      <select className="field min-w-0" value={value} onChange={(e) => onPick(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}

/** When and to whom the notification comes. */
export const BellNote = ({ children }: { children: React.ReactNode }) => (
  <p className="flex items-center gap-2.5 rounded-[18px] bg-honey-tint px-3.5 py-2.5 text-[16px] leading-[21px] text-honey-ink"><Icon name="bell" size={22} className="shrink-0" />{children}</p>
)
/** "на твоя телефон", "на телефона на Мила", "на всички телефони" */
export function useWhere() {
  const { data, me } = useStore()
  return (who: string) => {
    if (who === me) return 'на твоя телефон'
    const member = data.members.find((m) => m.user_id === who)
    return member ? `на телефона на ${member.name}` : 'на всички телефони'
  }
}

export const PhoneButton = ({ item, phone = item.data.phone ?? '' }: { item: KidItem; phone?: string }) => {
  const number = phone.replace(/[^\d+]/g, '')
  return number ? <a href={`tel:${number}`} aria-label={`Обади се на ${item.title}`} className="soft-btn grid h-11 shrink-0 place-items-center px-4 text-[15px]">Обади се</a> : null
}

export const PickTile = ({ icon, tint, label, onClick }: { icon: IconName; tint: string; label: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className={`press flex min-h-[82px] flex-col justify-between gap-1 rounded-[22px] p-3.5 text-left font-extrabold ${tint}`}>
    <Icon name={icon} size={26} weight={2} />
    {cap(label)}
  </button>
)
