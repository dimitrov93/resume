'use client'

import { useEffect, useState } from 'react'
import { Icon } from '@/components/Icon'
import { TalkingCat } from '@/components/ai/TalkingCat'
import { MAX_TEXT } from '@/lib/ai'
import { MAX_SECONDS, useVoice } from '@/lib/useVoice'

type Props = {
  /** What the person is asked for. */
  label: string
  examples: string[]
  /** The words on the button that sends the text. */
  action: string
  text: string
  onText: (text: string) => void
  problem: string
  onProblem: (text: string) => void
  onSaid: (said: File | string) => void
}

/** Where the person says or writes something for the AI. */
export function Ask({ label, examples, action, text, onText, problem, onProblem, onSaid }: Props) {
  const { state, seconds, levels, start, finish, cancel } = useVoice({ onDone: onSaid, onProblem })
  const [example, setExample] = useState(0)
  const on = state === 'on'
  useEffect(() => {
    const timer = setInterval(() => setExample((n) => (n + 1) % examples.length), 3600)
    return () => clearInterval(timer)
  }, [examples.length])
  const left = Math.ceil(MAX_SECONDS - seconds)

  return (
    <div className="mt-4 text-center">
      <div className="flex min-h-[74px] items-end justify-center">
        <p className={`ai-bubble relative max-w-[320px] rounded-[22px] bg-white px-5 py-3 text-[18px] leading-6 font-extrabold ${problem && !on ? 'text-coral-ink' : ''}`}>
          {on ? <span role="status">Слушам те…</span> : problem ? <span role="alert">{problem}</span> : <span key={example} className="ai-example block">„{examples[example]}“</span>}
        </p>
      </div>
      <div className="mt-3"><TalkingCat level={on ? levels.at(-1) : 0} /></div>

      {on ? (
        <div className="mt-5">
          <div aria-hidden className="flex h-16 items-center justify-center gap-[5px]">
            {levels.map((l, i) => <span key={i} className="w-[6px] rounded-full bg-pine" style={{ height: 8 + l * 56, opacity: 0.35 + (0.65 * i) / levels.length }} />)}
          </div>
          <p className={`mt-1 mb-4 text-[17px] font-extrabold tabular-nums ${left <= 10 ? 'text-coral-ink' : 'text-soft'}`}>{left <= 10 ? `Още ${left} сек` : `0:${String(Math.floor(seconds)).padStart(2, '0')}`}</p>
          <button onClick={finish} className="main-btn flex items-center justify-center gap-2.5"><Icon name="check" weight={3} />Готово</button>
          <button onClick={cancel} className="press mt-1 h-12 w-full font-extrabold text-soft">Откажи</button>
        </div>
      ) : (
        <>
          <button onClick={() => { onProblem(''); void start() }} disabled={state === 'starting'} aria-label="Говори" className="press mx-auto mt-4 grid size-[84px] place-items-center rounded-full bg-sun shadow-[0_6px_16px_rgb(18_48_43/0.18)] disabled:opacity-60"><Icon name="mic" size={40} weight={2.2} /></button>
          <p className="mt-2 font-extrabold">{state === 'starting' ? 'Пускам микрофона…' : 'Докосни и говори'}</p>
          <form className="mt-5" onSubmit={(e) => { e.preventDefault(); if (text.trim()) onSaid(text.trim()) }}>
            <textarea aria-label={label} rows={2} maxLength={MAX_TEXT} placeholder="или го напиши тук" value={text} onChange={(e) => onText(e.target.value)} className="field field-sizing-content resize-none h-auto! max-h-[220px] min-h-[76px] py-3 text-left" />
            {text.trim() && <button className="main-btn mt-2.5">{action}</button>}
          </form>
          <p className="note mt-3">Казаното се разбира от Gemini на Google.</p>
        </>
      )}
    </div>
  )
}
