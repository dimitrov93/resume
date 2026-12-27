'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Field } from '@/components/ui'
import { supabase } from '@/lib/supabase'

export default function SignInPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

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
      <h1 className="mb-5">Вкъщи</h1>
      <form onSubmit={submit} className="grid gap-4 rounded-[24px] bg-white p-5">
        <Field label="Имейл" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Парола" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p role="alert" className="font-bold text-late">{error}</p>}
        <button className="main-btn" disabled={busy}>Влез</button>
      </form>
    </main>
  )
}
