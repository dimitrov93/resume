'use client'

import { useEffect, useState } from 'react'
import { TalkingCat } from '@/components/ai/TalkingCat'

const STEPS = ['Мисля какво каза…', 'Обикалям магазините…', 'Сравнявам цените…', 'Пълня кошницата…', 'Още малко…']

/** While the products are looked for. `said` is known only when it was written. */
export function Finding({ said }: { said: string }) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setStep((n) => Math.min(n + 1, STEPS.length - 1)), 2200)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="mt-24 text-center">
      <TalkingCat thinking />
      <p role="status" key={step} className="pop mt-5 text-[22px] leading-7 font-black">{STEPS[step]}</p>
      {said && <p className="mx-auto mt-2 line-clamp-3 max-w-[320px] text-soft">„{said}“</p>}
    </div>
  )
}
