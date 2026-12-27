'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { finishGoogle, showGoogleButton } from '@/lib/google'
import { hasSavedSession } from '@/lib/supabase'

export default function SignInPage() {
  const router = useRouter()
  const button = useRef<HTMLDivElement>(null)
  const started = useRef(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    const run = async () => {
      const hash = new URLSearchParams(window.location.hash.slice(1))
      const token = hash.get('google')
      if (!token && hasSavedSession()) return router.replace('/')
      if (window.location.hash) window.history.replaceState(null, '', '/vlez')
      if (hash.has('noaccess')) setError('Този профил няма достъп до дома.')
      else if (hash.has('error')) setError('Влизането с Google не стана. Опитай пак.')
      if (token) {
        setBusy(true)
        const problem = await finishGoogle(token)
        if (!problem) return router.replace('/')
        setBusy(false)
        setError(problem)
      }
      if (button.current) await showGoogleButton(button.current).catch(() => setError('Google не се зареди. Провери връзката и отвори страницата пак.'))
    }
    void run()
  }, [router])

  return (
    <main className="page">
      <h1>Вкъщи</h1>
      <p className="mt-1 mb-5 text-soft">Влез, за да виждате едно и също и двамата.</p>
      <div className="grid gap-4 rounded-[24px] bg-white p-5">
        {busy && <p role="status" className="text-center font-extrabold">Влизаме…</p>}
        {error && <p role="alert" className="font-bold text-late">{error}</p>}
        <div ref={button} className="flex min-h-11 justify-center" />
      </div>
      <Link href="/poveritelnost" className="mt-3 flex h-11 items-center justify-center text-[15px] text-soft underline underline-offset-4">Поверителност</Link>
    </main>
  )
}
