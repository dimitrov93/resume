'use client'

import { useEffect, useState } from 'react'
import { TalkingCat } from '@/components/ai/TalkingCat'

/** While the AI is thinking; `steps` are its words, one after another. `said` is known only when it was written. */
export function Finding({ steps, said }: { steps: string[]; said: string }) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setStep((n) => Math.min(n + 1, steps.length - 1)), 2200)
    return () => clearInterval(timer)
  }, [steps.length])
  return (
    <div className="mt-24 text-center">
      <TalkingCat thinking />
      <p role="status" key={step} className="pop mt-5 text-[22px] leading-7 font-black">{steps[step]}</p>
      {said && <p className="mx-auto mt-2 line-clamp-3 max-w-[320px] text-soft">„{said}“</p>}
    </div>
  )
}
