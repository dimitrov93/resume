'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { finishGoogle, showGoogleButton } from '@/lib/google'
import { hasSavedSession } from '@/lib/supabase'
import { Door } from '@/components/homes/Door'
import { House3D } from '@/components/homes/House3D'

const FAILED = 'Влизането с Google не стана. Опитай пак.'

/** `in`: Google sent the person back and the sign-in is being finished; `door`: it worked. */
type Step = 'out' | 'in' | 'door'

export default function SignInPage() {
  const router = useRouter()
  const button = useRef<HTMLDivElement>(null)
  const started = useRef(false)
  const [error, setError] = useState('')
  const [step, setStep] = useState<Step>('out')

  useEffect(() => {
    if (started.current) return
    started.current = true
    const run = async () => {
      const hash = new URLSearchParams(window.location.hash.slice(1))
      const token = hash.get('google')
      if (!token && hasSavedSession()) return router.replace('/')
      if (window.location.hash) window.history.replaceState(null, '', '/vlez')
      if (hash.has('error')) setError(FAILED)
      if (token) {
        setStep('in')
        const problem = await finishGoogle(token)
        if (!problem) return setStep('door')
        setStep('out')
        setError(problem)
      }
      if (button.current) await showGoogleButton(button.current).catch(() => setError('Google не се зареди. Провери връзката и отвори страницата пак.'))
    }
    void run()
  }, [router])

  const enter = useCallback(() => {
    // The door was the opening; the house of Opening.tsx is not shown after it.
    document.documentElement.dataset.opened = ''
    try {
      sessionStorage.setItem('opened', '1')
    } catch {}
    router.replace('/')
  }, [router])

  const fade = `transition-opacity duration-300 ${step === 'door' ? 'opacity-0' : ''}`
  return (
    <main className="sign-in">
      <div className="sign-in-scene">
        <div className={`absolute top-[27.5%] left-1/2 aspect-square w-[77%] -translate-x-1/2 rounded-full bg-[#ffe9b8] ${fade}`} />
        <div className={`sign-in-house ${step === 'door' ? 'opacity-0 transition-opacity delay-300 duration-150' : ''}`}><House3D hero kind="house" hue="honey" facing={step === 'door'} /></div>
        {step !== 'out' && <Door go={step === 'door'} onIn={enter} />}
      </div>
      <div className={`pointer-events-none absolute inset-x-0 top-0 mx-auto max-w-[520px] px-6 ${fade}`} style={{ paddingTop: 'calc(env(safe-area-inset-top) + min(6dvh, 48px))' }}>
        <h1 className="text-[clamp(44px,8dvh,62px)]! leading-[1.05]!">Вкъщи</h1>
        <p className="mt-2 text-[18px] font-bold">Всичко за дома на едно място. Вижда го само твоето домакинство.</p>
      </div>
      <div className={`absolute inset-x-0 bottom-0 mx-auto grid max-w-[520px] justify-items-center gap-2 px-6 ${fade}`} style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 16px)' }}>
        {error && <p role="alert" className="rounded-[18px] bg-white px-4 py-3 font-bold text-late">{error}</p>}
        {step === 'out' ? <div ref={button} className="flex min-h-[52px] items-center justify-center" /> : <p role="status" className="grid min-h-[52px] place-items-center text-[18px] font-black">Влизаме…</p>}
        <Link href="/poveritelnost" className="flex h-11 items-center px-3 text-[15px] text-honey-ink underline underline-offset-4">Поверителност</Link>
      </div>
    </main>
  )
}
