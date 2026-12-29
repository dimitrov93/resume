'use client'

import { Loading } from '@/components/ui'
import { factGroups } from '@/lib/carFacts'
import type { Car } from '@/lib/types'
import { useCarFacts } from '@/lib/useCarFacts'

/** The technical data of the model. It fills itself in once the engine is known. */
export function FactsCard({ car, ready }: { car: Car; ready: boolean }) {
  const { facts, problem, ask, possible } = useCarFacts(car, ready)
  if (!possible) return null
  const groups = facts && factGroups(facts)
  return (
    <section className="card p-4">
      <h2>Технически данни</h2>
      {!groups && !problem && <div role="status" aria-label="Търся данните" className="mt-3 grid gap-2.5">{[0, 1, 2, 3].map((i) => <Loading key={i} className="h-7 rounded-xl bg-line" />)}</div>}
      {!groups && problem && (
        <>
          <p className="mt-1 text-soft">{problem}</p>
          <button onClick={() => void ask()} className="min-h-11 font-extrabold text-pine">Опитай пак</button>
        </>
      )}
      {groups?.map((g) => (
        <div key={g.name} className="mt-2">
          <h3 className="note">{g.name}</h3>
          <dl>
            {g.rows.map(([k, v]) => (
              <div key={k} className="flex min-h-10 items-center justify-between gap-4 py-1"><dt className="shrink-0 text-soft">{k}</dt><dd className="min-w-0 text-right font-extrabold break-words select-text">{v}</dd></div>
            ))}
          </dl>
        </div>
      ))}
      {groups && <p className="note mt-2">{groups.length ? 'По модела и двигателя, от AI. Преди да купиш масло или гуми, провери в книжката.' : 'За този двигател не намерих сигурни данни.'}</p>}
    </section>
  )
}
