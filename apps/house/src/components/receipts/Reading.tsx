'use client'

import { useEffect, useState } from 'react'

const STEPS = ['Разглеждам бележката…', 'Търся датата и магазина…', 'Преписвам продуктите…', 'Смятам дали излиза…', 'Още малко, дълга е…']

/** The photo while it is being read. */
export function Reading({ photo }: { photo: string }) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setStep((n) => Math.min(n + 1, STEPS.length - 1)), 4000)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="mt-5 text-center">
      <div className="relative mx-auto h-[46dvh] w-fit max-w-full overflow-hidden rounded-[24px] bg-line">
        {/* eslint-disable-next-line @next/next/no-img-element -- a photo from the phone, not a file of the site */}
        <img src={photo} alt="Твоята снимка" className="h-full max-w-full object-cover" />
        <div aria-hidden className="till-beam absolute inset-0" />
      </div>
      <p role="status" key={step} className="pop mt-5 text-[20px] font-black">{STEPS[step]}</p>
      <p className="note mt-1">Обикновено отнема няколко секунди. Не затваряй екрана.</p>
    </div>
  )
}
