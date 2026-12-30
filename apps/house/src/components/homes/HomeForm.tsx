'use client'

import { useState } from 'react'
import { HUES, KINDS, type HomeLook } from '@/lib/homeRules'
import { keysOf } from '@/lib/text'
import { Icon } from '@/components/Icon'
import { HouseBanner, HousePicture } from '@/components/homes/House3D'
import { Field } from '@/components/ui'

const IDEAS = ['У дома', 'Вилата', 'При нашите']

/** The name and the picture of a household, on a screen of its own. `save` leaves the screen when it works. */
export function HomeForm({ start, title, label, save, onBack }: { start?: HomeLook; title: string; label: string; save: (look: HomeLook) => Promise<boolean>; onBack: () => void }) {
  const [look, setLook] = useState<HomeLook>(start ?? { name: '', kind: 'house', hue: 'honey' })
  const [busy, setBusy] = useState(false)
  const change = (patch: Partial<HomeLook>) => setLook((old) => ({ ...old, ...patch }))
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    if (!(await save({ ...look, name: look.name.trim() }))) setBusy(false)
  }
  return (
    <main className="page focused">
      <form onSubmit={(e) => void submit(e)}>
        <header className="flex items-center gap-3">
          <button type="button" aria-label="Назад" onClick={onBack} className="press grid size-12 shrink-0 place-items-center rounded-2xl bg-white"><Icon name="back" size={22} weight={2.6} /></button>
          <h1 className="text-[26px]! leading-8!">{title}</h1>
        </header>
        <HouseBanner kind={look.kind} hue={look.hue} height={200} className="mt-4 rounded-[24px]" />
        <div className="mt-4 grid gap-4">
          <Field label="Как му казвате?" required maxLength={40} pattern=".*\S.*" placeholder="У дома" value={look.name} onChange={(e) => change({ name: e.target.value })} />
          {!start && (
            <div className="flex flex-wrap gap-2">
              {IDEAS.map((name) => <button key={name} type="button" onClick={() => change({ name })} className="press h-11 rounded-2xl bg-white px-4 font-extrabold text-pine">{name}</button>)}
            </div>
          )}
          <div role="group" aria-label="Картинка" className="grid grid-cols-3 gap-2.5">
            {keysOf(KINDS).map((kind) => (
              <button key={kind} type="button" aria-label={KINDS[kind]} aria-pressed={look.kind === kind} onClick={() => change({ kind })} className="press grid h-[92px] place-items-center overflow-hidden rounded-[18px] outline-offset-2 transition-colors aria-pressed:outline-3 aria-pressed:outline-pine" style={{ background: HUES[look.hue].soft }}>
                <HousePicture kind={kind} hue={look.hue} className="w-[104px]" />
              </button>
            ))}
          </div>
          <div role="group" aria-label="Цвят" className="flex gap-4 px-1">
            {keysOf(HUES).map((hue) => <button key={hue} type="button" aria-label={HUES[hue].label} aria-pressed={look.hue === hue} onClick={() => change({ hue })} className="press size-11 rounded-full outline-offset-3 aria-pressed:outline-3 aria-pressed:outline-ink" style={{ background: HUES[hue].dot }} />)}
          </div>
        </div>
        <div className="foot"><button disabled={busy} className="main-btn">{label}</button></div>
      </form>
    </main>
  )
}
