'use client'

import { useStore } from '@/lib/store'
import { vinFacts } from '@/lib/vinFacts'

/** The VIN, ready to be copied for a service or a parts shop, and what is written in it. */
export function VinCard({ vin }: { vin: string }) {
  const { say } = useStore()
  if (!vin) return null
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(vin)
      say('VIN номерът е копиран.')
    } catch {
      say('Не се копира. Задръж номера и го избери.')
    }
  }
  return (
    <section className="card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2>От VIN номера</h2>
        <button onClick={() => void copy()} className="soft-btn h-11 shrink-0 px-4 text-[16px]">Копирай</button>
      </div>
      <p className="mt-2 rounded-2xl bg-ground px-3 py-2.5 text-center text-[18px] font-black tracking-wide break-all select-text">{vin}</p>
      <dl className="mt-1">
        {vinFacts(vin).map(([k, v]) => (
          <div key={k} className="flex min-h-10 items-center justify-between gap-4 py-1"><dt className="shrink-0 text-soft">{k}</dt><dd className="min-w-0 text-right font-extrabold break-words select-text">{v}</dd></div>
        ))}
      </dl>
    </section>
  )
}
