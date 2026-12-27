'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Field } from '@/components/ui'
import { GOOGLE_CLIENT_ID, finishGoogle, showGoogleButton } from '@/lib/google'
import { setLocalMode } from '@/lib/local'
import { supabase } from '@/lib/supabase'

const NO_GOOGLE = 'Google не се зареди. Провери връзката и опитай пак.'

export default function SignInPage() {
  const router = useRouter()
  const button = useRef<HTMLDivElement>(null)
  const started = useRef(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    const run = async () => {
      const hash = new URLSearchParams(window.location.hash.slice(1))
      const token = hash.get('google')
      const failed = hash.has('error') || hash.has('noaccess')
      if (token || failed) window.history.replaceState(null, '', '/vlez')
      if (hash.has('noaccess')) setError('Този профил няма достъп до дома.')
      else if (failed) setError('Влизането с Google не стана. Опитай пак.')
      if (token) {
        setBusy(true)
        const problem = await finishGoogle(token)
        if (!problem) return router.replace('/')
        setBusy(false)
        setError(problem)
      }
      if (GOOGLE_CLIENT_ID && button.current) await showGoogleButton(button.current).catch(() => setError(NO_GOOGLE))
    }
    void run()
  }, [router])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (!error) return router.replace('/')
    setError(error.code === 'invalid_credentials' ? 'Имейлът или паролата не са верни.' : 'Влизането не стана. Провери връзката и опитай пак.')
  }
  return (
    <main className="page">
      <h1>Вкъщи</h1>
      <p className="mt-1 mb-5 text-soft">Влез, за да виждате едно и също и двамата.</p>
      <div className="grid gap-4 rounded-[24px] bg-white p-5">
        {busy && <p role="status" className="font-extrabold">Влизаме…</p>}
        {error && <p role="alert" className="font-bold text-late">{error}</p>}
        {GOOGLE_CLIENT_ID && <div ref={button} className="flex min-h-11 justify-center" />}
        <details open={!GOOGLE_CLIENT_ID}>
          <summary className="flex h-11 cursor-pointer items-center justify-center font-extrabold text-pine">Влез с парола</summary>
          <form onSubmit={submit} className="grid gap-4 pt-2">
            <Field label="Имейл" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <Field label="Парола" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <button className="main-btn" disabled={busy}>Влез</button>
          </form>
        </details>
      </div>
      <button
        className="mt-4 h-11 w-full font-extrabold text-soft"
        onClick={() => {
          setLocalMode(true)
          router.replace('/')
        }}
      >
        Продължи без профил, само тук
      </button>
      <Link href="/poveritelnost" className="mt-2 flex h-11 items-center justify-center text-[15px] text-soft underline underline-offset-4">Поверителност</Link>
    </main>
  )
}
