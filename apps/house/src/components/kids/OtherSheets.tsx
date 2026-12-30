'use client'

import { useEffect, useState } from 'react'
import { Face, KidView } from '@/components/kids/KidPicture'
import { Dropdown, Group, KidPick } from '@/components/kids/parts'
import { PhotoPick } from '@/components/receipts/PhotoPick'
import { Area, Field, Sheet, SheetForm } from '@/components/ui'
import { todayIso } from '@/lib/dates'
import { shrink } from '@/lib/files'
import { CUTS, HAIRS, MEMORIES, ROLES, SHIRTS, SKINS, titled } from '@/lib/kids'
import { useStore } from '@/lib/store'
import { keysOf, optionsOf } from '@/lib/text'
import type { Kid, KidItem, KidRole, MemoryKind } from '@/lib/types'
import { readMoney } from '@/lib/units'
import { useKids } from '@/lib/useKids'

/** Deletes what the sheet is about; it can be brought back from the toast. */
function DropButton({ item, children = 'Изтрий' }: { item: KidItem; children?: string }) {
  const { dropItem } = useKids()
  return <button className="delete-btn mt-3" onClick={(e) => { const el = e.currentTarget; void dropItem(item).then((ok) => ok && el.closest('dialog')?.close()) }}>{children}</button>
}
type Props = { item?: KidItem; kid: string; onClose: () => void }

/** A meeting, a celebration, a day off. */
export function EventForm({ item, kid: first, onClose }: Props) {
  const { add, edit, say } = useStore()
  const [kid, setKid] = useState(item?.kid_id ?? first)
  const [title, setTitle] = useState(item?.title ?? '')
  const [day, setDay] = useState(item?.day ?? '')
  const [at, setAt] = useState(item?.at?.slice(0, 5) ?? '')
  const [note, setNote] = useState(item?.note ?? '')
  const save = async () => {
    if (!title.trim() || !day) {
      say(title.trim() ? 'Избери датата.' : 'Напиши какво е.')
      return false
    }
    const row = { kid_id: kid, title: titled(title), day, at: at || null, note: note.trim() }
    return item ? edit('kid_items', item.id, row) : !!(await add('kid_items', { ...row, kind: 'event' }))
  }
  return (
    <Sheet title={item ? 'Дата' : 'Нова дата'} onClose={onClose}>
      <SheetForm save={save}>
        {!item && <KidPick value={kid} onPick={(id) => id && setKid(id)} />}
        <Field label="Какво" placeholder="родителска среща, празник, почивен ден" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Дата" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
          <Field label="Час, ако има" type="time" value={at} onChange={(e) => setAt(e.target.value)} />
        </div>
        <Field label="Бележка" placeholder="къде, какво да носим" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      </SheetForm>
      {item && <DropButton item={item} />}
    </Sheet>
  )
}

export function FeeForm({ item, kid: first, onClose }: Props) {
  const { add, edit, say } = useStore()
  const [kid, setKid] = useState(item?.kid_id ?? first)
  const [title, setTitle] = useState(item?.title ?? '')
  const [amount, setAmount] = useState(item ? String(item.data.amount ?? '').replace('.', ',') : '')
  const [day, setDay] = useState(item?.day ?? '')
  const save = async () => {
    const sum = readMoney(amount)
    const wrong = !title.trim() ? 'Напиши за какво е.' : !sum ? 'Напиши сумата.' : !day ? 'Избери до кога се плаща.' : ''
    if (wrong) {
      say(wrong)
      return false
    }
    const row = { kid_id: kid, title: titled(title).slice(0, 60), day, data: { amount: sum } }
    return item ? edit('kid_items', item.id, row) : !!(await add('kid_items', { ...row, kind: 'fee' }))
  }
  return (
    <Sheet title="Такса" onClose={onClose}>
      <SheetForm save={save}>
        {!item && <KidPick value={kid} onPick={(id) => id && setKid(id)} />}
        <Field label="За какво" placeholder="градина, столова, отбор" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Сума в евро" inputMode="decimal" placeholder="0,00" maxLength={9} value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Field label="Плаща се до" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </div>
      </SheetForm>
      {item && <DropButton item={item} />}
    </Sheet>
  )
}

export function MemoryForm({ item, kid: first, onClose }: Props) {
  const { add, edit, putDocument, dropDocument, documentUrl, say } = useStore()
  const [kid, setKid] = useState(item?.kid_id ?? first)
  const [kind, setKind] = useState<MemoryKind>(item?.data.memory ?? 'funny')
  const [title, setTitle] = useState(item?.title ?? '')
  const [day, setDay] = useState(item?.day ?? todayIso())
  const [note, setNote] = useState(item?.note ?? '')
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const old = item?.data.photo?.path
  useEffect(() => {
    if (old) void documentUrl(old).then((u) => setUrl((now) => now ?? u))
  }, [old, documentUrl])
  const pick = async ([photo]: File[]) => {
    const small = await shrink(photo)
    setFile(small)
    setUrl(URL.createObjectURL(small))
  }
  const save = async () => {
    const name = titled(title) || (kind === 'funny' || kind === 'other' ? '' : MEMORIES[kind])
    if (!name || !day || day > todayIso()) {
      say(name ? 'Избери кога е станало.' : 'Напиши какво стана.')
      return false
    }
    const path = file ? await putDocument(file, file.type) : old
    if (file && !path) {
      say('Снимката не се качи. Опитай пак.')
      return false
    }
    const row = { kid_id: kid, title: name, day, note: note.trim(), data: { memory: kind, photo: path ? { path } : null } }
    const ok = item ? await edit('kid_items', item.id, row) : !!(await add('kid_items', { ...row, kind: 'memory' }))
    if (file) void dropDocument(ok ? (old ?? '') : path!)
    return ok
  }
  return (
    <Sheet title={item ? 'Спомен' : 'Нов спомен'} onClose={onClose}>
      <SheetForm save={save}>
        {!item && <KidPick value={kid} onPick={(id) => id && setKid(id)} />}
        {/* eslint-disable-next-line @next/next/no-img-element -- private, with a link that expires */}
        {url && <img src={url} alt="" className="max-h-[46dvh] w-full rounded-[20px] object-contain" />}
        <PhotoPick label={url ? 'Смени снимката' : 'Добави снимка'} className="soft-btn h-14" onPick={(files) => void pick(files)} />
        <Dropdown label="Какво е" value={kind} options={optionsOf(MEMORIES)} onPick={(k) => setKind(k as MemoryKind)} />
        <Field label="Как да се казва" placeholder={kind === 'word' ? 'коя беше думата' : 'какво стана'} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        <Field label="Кога" type="date" max={todayIso()} value={day} onChange={(e) => setDay(e.target.value)} />
        <Area label="Бележка" rows={3} placeholder="къде беше, кой беше там" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
      </SheetForm>
      {item && <DropButton item={item} />}
    </Sheet>
  )
}

export function PersonForm({ item, kid: first, onClose }: Props) {
  const { add, edit, say } = useStore()
  const [kid, setKid] = useState<string | null>(item ? item.kid_id : first)
  const [role, setRole] = useState<KidRole>(item?.data.role ?? 'doctor')
  const [title, setTitle] = useState(item?.title ?? '')
  const [phone, setPhone] = useState(item?.data.phone ?? '')
  const save = async () => {
    if (!title.trim()) {
      say('Напиши името.')
      return false
    }
    const row = { kid_id: kid, title: titled(title), data: { role, phone: phone.trim() } }
    return item ? edit('kid_items', item.id, row) : !!(await add('kid_items', { ...row, kind: 'person' }))
  }
  return (
    <Sheet title={item ? 'Контакт' : 'Нов контакт'} onClose={onClose}>
      <SheetForm save={save}>
        <KidPick value={kid} onPick={setKid} all />
        <Dropdown label="Какъв е" value={role} options={optionsOf(ROLES)} onPick={(r) => setRole(r as KidRole)} />
        <Field label="Име" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} />
        <Field label="Телефон" type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />
        {(role === 'family' || role === 'sitter') && <p className="note">Ще може да се избира и кога води или взима от занимание.</p>}
      </SheetForm>
      {item && <DropButton item={item} />}
    </Sheet>
  )
}

function Colours<T extends string>({ label, of, value, onPick }: { label: string; of: Record<T, { label: string; hex: string }>; value: T; onPick: (value: T) => void }) {
  return (
    <Group label={label} className="flex gap-3 p-1">
      {keysOf(of).map((c) => <button key={c} type="button" aria-label={of[c].label} aria-pressed={c === value} onClick={() => onPick(c)} style={{ background: of[c].hex }} className="press size-11 rounded-full border-3 border-white ring-2 ring-line aria-pressed:ring-3 aria-pressed:ring-pine" />)}
    </Group>
  )
}

/** The child and how it is drawn; the drawing changes at once. */
export function KidForm({ kid, onAdded, onDrop, onClose }: { kid?: Kid; onAdded?: (id: string) => void; onDrop?: () => void; onClose: () => void }) {
  const { data, add, edit, say } = useStore()
  const [name, setName] = useState(kid?.name ?? '')
  const [born, setBorn] = useState(kid?.born ?? '')
  const [place, setPlace] = useState(kid?.place ?? '')
  const free = keysOf(SHIRTS).find((s) => !data.kids.some((k) => k.shirt === s)) ?? 'leaf'
  const [look, setLook] = useState({ cut: kid?.cut ?? 'curly', hair: kid?.hair ?? 'brown', skin: kid?.skin ?? 'light', shirt: kid?.shirt ?? free } as Pick<Kid, 'cut' | 'hair' | 'skin' | 'shirt'>)
  const save = async () => {
    if (!name.trim() || born > todayIso()) {
      say(name.trim() ? 'Роденият ден не може да е напред.' : 'Напиши името.')
      return false
    }
    const row = { name: name.trim(), born: born || null, place: place.trim(), ...look }
    if (kid) return edit('kids', kid.id, row)
    const id = await add('kids', { ...row, position: Math.max(-1, ...data.kids.map((k) => k.position)) + 1 })
    if (id) onAdded?.(id)
    return !!id
  }
  return (
    <Sheet title={kid ? 'Данни' : 'Ново дете'} onClose={onClose} stage={<KidView kid={{ ...look, born: born || null }} className="bottom-3 h-[188px]" />}>
      <SheetForm save={save} label={kid ? undefined : 'Добави'}>
        <input aria-label="Име" placeholder="Как се казва?" autoComplete="off" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} className="w-full border-b-3 border-line bg-transparent py-1.5 text-center text-[28px] leading-[34px] font-black outline-none placeholder:text-soft focus:border-sun" />
        <Field label="Роден ден" type="date" max={todayIso()} value={born} onChange={(e) => setBorn(e.target.value)} />
        <Field label="Градина или училище" placeholder="група, клас" maxLength={60} value={place} onChange={(e) => setPlace(e.target.value)} />
        <Group label="Прическа" className="grid grid-cols-4 gap-2">
          {keysOf(CUTS).map((cut) => <button key={cut} type="button" aria-label={CUTS[cut]} aria-pressed={look.cut === cut} onClick={() => setLook({ ...look, cut })} className="press grid h-20 place-items-center rounded-[20px] bg-chip aria-pressed:bg-mist aria-pressed:ring-3 aria-pressed:ring-pine aria-pressed:ring-inset"><Face kid={{ ...look, cut }} size={58} /></button>)}
        </Group>
        <Colours label="Коса" of={HAIRS} value={look.hair} onPick={(hair) => setLook({ ...look, hair })} />
        <Colours label="Кожа" of={SKINS} value={look.skin} onPick={(skin) => setLook({ ...look, skin })} />
        <Colours label="Любим цвят, с него е и в програмата" of={SHIRTS} value={look.shirt} onPick={(shirt) => setLook({ ...look, shirt })} />
      </SheetForm>
      {onDrop && <button className="delete-btn mt-3" onClick={onDrop}>Изтрий профила</button>}
    </Sheet>
  )
}

export function DropKid({ kid, onDropped, onClose }: { kid: Kid; onDropped: () => void; onClose: () => void }) {
  const { dropKid } = useKids()
  const close = (e: React.MouseEvent<HTMLElement>) => e.currentTarget.closest('dialog')?.close()
  return (
    <Sheet title={`Изтриване на „${kid.name}“?`} onClose={onClose}>
      <p>Изтриват се и програмата, прегледите, ваксините, мерките, таксите и спомените.</p>
      <div className="mt-5 flex gap-2.5">
        <button onClick={close} className="soft-btn h-14 flex-1 text-[18px]">Отказ</button>
        <button onClick={(e) => { close(e); onDropped(); void dropKid(kid) }} className="press h-14 flex-1 rounded-[20px] bg-late text-[18px] font-black text-white">Изтрий</button>
      </div>
    </Sheet>
  )
}
