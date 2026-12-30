'use client'

import { Icon } from '@/components/Icon'
import { Face } from '@/components/kids/KidPicture'
import type { Open } from '@/components/kids/KidSheets'
import { lookOf } from '@/components/kids/look'
import { WhoPictures } from '@/components/kids/parts'
import { addDays, shortDate, todayIso, weekday } from '@/lib/dates'
import { SHIRTS, WEEK, clashOf, driveText, happeningsOf, hm, mondayOf, weekTitle } from '@/lib/kids'
import { useStore } from '@/lib/store'
import { cap } from '@/lib/text'
import { useKids, useWho } from '@/lib/useKids'

/** The week of one child or of all, and what there is on the chosen day. */
export function Week({ kid, day, onDay, onOpen }: { kid?: string; day: string; onDay: (day: string) => void; onOpen: (open: Open) => void }) {
  const { data, me } = useStore()
  const { changeDay } = useKids()
  const name = useWho()
  const monday = mondayOf(day)
  const list = happeningsOf(data, day, kid)
  const clash = day >= todayIso() ? clashOf(happeningsOf(data, day)) : null
  const shown = clash && (!kid || clash.some((h) => h.kid.id === kid)) ? clash : null
  // Somebody else of the household who can take one of the two.
  const other = shown && data.members.find((m) => m.user_id !== shown[0].who)
  const arrow = (icon: 'back' | 'next', label: string, by: number) => <button aria-label={label} onClick={() => onDay(addDays(day, by))} className="press grid size-11 shrink-0 place-items-center text-pine"><Icon name={icon} size={22} weight={2.6} /></button>
  const word = weekday(day)
  return (
    <section className="card px-4 py-3">
      <div className="flex items-center">
        <h2 className="min-w-0 flex-1">{weekTitle(monday)}</h2>
        {arrow('back', 'Предишната седмица', -7)}
        <span className="-mr-2">{arrow('next', 'Следващата седмица', 7)}</span>
      </div>
      <div className="-mx-1.5 mb-1.5 grid grid-cols-7 gap-[3px]">
        {WEEK.map((short, i) => {
          const d = addDays(monday, i)
          const kids = [...new Set(happeningsOf(data, d, kid).filter((h) => !h.off).map((h) => h.kid))]
          const on = d === day
          return (
            <button key={short} aria-pressed={on} aria-label={`${weekday(d)}, ${shortDate(d)}${kids.length ? ', има нещо' : ''}`} onClick={() => onDay(d)} className={`press grid h-[72px] content-center justify-items-center rounded-[18px] text-[14px] leading-[18px] ${on ? 'bg-pine text-white' : 'text-soft'}`}>
              {short}
              <b className={`text-[18px] leading-[22px] font-black ${on ? '' : 'text-ink'} ${d === todayIso() ? 'underline decoration-sun decoration-3 underline-offset-3' : ''}`}>{Number(d.slice(8))}</b>
              <span className="mt-1 flex h-2 gap-[3px]">{kids.slice(0, 4).map((k) => <span key={k.id} className={`size-2 rounded-full ${on ? 'ring-[1.5px] ring-white' : ''}`} style={{ background: SHIRTS[k.shirt].hex }} />)}</span>
            </button>
          )
        })}
      </div>
      {list.length ? (
        <ul className="grid gap-2">
          {list.map((h) => {
            const look = lookOf(h.item)
            const drive = h.off ? 'този път няма да ходи' : driveText(h, name)
            return (
              <li key={h.item.id}>
                <button onClick={() => onOpen(h.item.kind === 'plan' ? { is: 'day', id: h.item.id } : { is: h.item.kind as 'visit' | 'event', id: h.item.id })} className={`press flex min-h-[62px] w-full items-center gap-3 rounded-[20px] px-3 py-2.5 text-left ${h.off ? 'bg-chip text-soft' : look.tint}`}>
                  {h.at && <span className="w-12 shrink-0 text-[18px] leading-[22px] font-black tabular-nums">{hm(h.at)}{h.ends && <small className="block text-[14px] leading-[18px] font-semibold">{hm(h.ends)}</small>}</span>}
                  {kid ? <Icon name={look.icon} className="shrink-0" /> : <Face kid={h.kid} />}
                  <span className="min-w-0 flex-1">
                    <span className={`block font-extrabold break-words ${h.off ? 'line-through' : ''}`}>{h.item.title}</span>
                    {drive && <span className="block text-[15px] leading-5 break-words">{cap(drive)}</span>}
                  </span>
                  {!h.off && <WhoPictures ids={[h.who, h.back]} />}
                </button>
              </li>
            )
          })}
        </ul>
      ) : <p className="pt-3 pb-2 text-center text-soft">{cap(word)} е {/а$|я$/.test(word) ? 'свободна' : 'свободен ден'}.</p>}
      {shown && (
        <div className="mt-2 grid justify-items-start gap-2.5 rounded-[20px] bg-honey px-3.5 py-3 font-extrabold">
          {cap(name(shown[0].who))} {shown[0].who === me ? 'водиш' : 'води'} {shown[0].kid.name} и {shown[1].kid.name} почти по едно и също време.
          {other && <button className="press h-11 rounded-2xl bg-white px-4 text-[16px] text-pine" onClick={() => void changeDay(shown[0], { who: other.user_id }, other.user_id === me ? 'Готово, ти водиш.' : `Готово, ${other.name} води.`)}>{other.user_id === me ? 'Аз ще водя' : `${other.name} да води`} {shown[0].kid.name}</button>}
        </div>
      )}
    </section>
  )
}
