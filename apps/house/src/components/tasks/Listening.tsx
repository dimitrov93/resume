'use client'

import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { AI_TASKS } from '@/lib/items'
import { MAX_SECONDS, type useVoice } from '@/lib/useVoice'

/** The sheet of a new task while it listens. What was said goes to the page that makes tasks from it. */
export function Listening({ voice: { state, seconds, levels, start, finish, cancel }, problem, onAgain, onBack }: { voice: ReturnType<typeof useVoice>; problem: string; onAgain: () => void; onBack: () => void }) {
  const left = Math.ceil(MAX_SECONDS - seconds)
  return (
    <div className="grid gap-3 text-center">
      {problem ? (
        <>
          <p role="alert" className="font-extrabold text-coral-ink">{problem}</p>
          <button type="button" onClick={() => { onAgain(); void start() }} className="main-btn flex items-center justify-center gap-2.5"><Icon name="mic" />Опитай пак</button>
        </>
      ) : (
        <>
          <div aria-hidden className="flex h-20 items-center justify-center gap-[5px]">
            {levels.map((l, i) => <span key={i} className="w-[6px] rounded-full bg-pine" style={{ height: 8 + l * 72, opacity: 0.35 + (0.65 * i) / levels.length }} />)}
          </div>
          <p role="status" className={`font-extrabold tabular-nums ${left <= 10 ? 'text-coral-ink' : 'text-soft'}`}>{state !== 'on' ? 'Пускам микрофона…' : left <= 10 ? `Още ${left} сек` : `0:${String(Math.floor(seconds)).padStart(2, '0')}`}</p>
          <p className="note mx-auto max-w-[300px]">Например „Утре да звънна на майстора и да взема крушки, напомни ми в 10“</p>
          <button type="button" disabled={state !== 'on'} onClick={finish} className="main-btn flex items-center justify-center gap-2.5"><Icon name="check" weight={3} />Готово</button>
        </>
      )}
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => { cancel(); onBack() }} className="press h-12 rounded-[18px] bg-ground font-extrabold">Назад</button>
        <Link href={AI_TASKS} className="press grid h-12 place-items-center rounded-[18px] bg-ground font-extrabold">Напиши го на AI</Link>
      </div>
      <p className="note">Казаното се разбира от Gemini на Google.</p>
    </div>
  )
}
