'use client'

import { useState } from 'react'
import { useStore } from '@/lib/store'
import { countPending, putAside, transfer } from '@/lib/transfer'

/** After the first sign-in: asks whether to bring along what was written without an account. */
export function TransferCard() {
  const { data, me, local, say, refresh } = useStore()
  const [count, setCount] = useState(() => (local ? 0 : countPending()))
  const [busy, setBusy] = useState(false)
  if (!count) return null

  const move = async () => {
    setBusy(true)
    const ok = await transfer(me, data.members).catch(() => false)
    setBusy(false)
    if (!ok) return say('Не се прехвърли докрай. Провери връзката и опитай пак.')
    await refresh()
    setCount(0)
    say('Всичко е прехвърлено.')
  }
  return (
    <section className="mt-4 rounded-[24px] bg-honey-tint p-4">
      <h2>Да прехвърля ли записаното тук?</h2>
      <p className="mt-1 text-honey-ink">На това устройство има {count === 1 ? '1 запис' : `${count} записа`} отпреди да влезеш.</p>
      <div className="mt-3 flex gap-2.5">
        <button disabled={busy} onClick={() => void move()} className="press h-12 flex-1 rounded-2xl bg-pine font-extrabold text-white disabled:opacity-60">{busy ? 'Прехвърлям…' : 'Да, прехвърли'}</button>
        <button disabled={busy} onClick={() => { putAside(); setCount(0) }} className="press h-12 rounded-2xl bg-white px-5 font-extrabold">Не</button>
      </div>
    </section>
  )
}
