'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Field } from '@/components/ui'
import { supabase } from '@/lib/supabase'

const ERRORS: Record<string, string> = {
  invite: 'Поканата е използвана или изтекла. Трябва нова.',
  password: 'Паролата трябва да е поне 8 знака.',
  fields: 'Провери името и имейла.',
  account: 'Не стана с този имейл. Може вече да има профил с него.',
}

export default function InvitePage() {
  const router = useRouter()
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const bind = (key: keyof typeof f) => ({ value: f[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [key]: e.target.value }) })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    // The code sits after "#", so it never reaches a server log.
    const { error } = await supabase.functions.invoke('join', { body: { ...f, code: window.location.hash.slice(1) } })
    if (error) {
      const body = await (error.context as Response | undefined)?.json?.().catch(() => null)
      setError(ERRORS[body?.error] ?? 'Не стана. Провери връзката и опитай пак.')
      return setBusy(false)
    }
    await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password })
    router.replace('/')
  }
  return (
    <main className="page">
      <h1>Добре дошли вкъщи</h1>
      <p className="mt-1 mb-5 text-soft">Избери име, имейл и парола. После влизаш с тях.</p>
      <form onSubmit={submit} className="grid gap-4 rounded-[24px] bg-white p-5">
        <Field label="Име" autoComplete="given-name" required maxLength={40} {...bind('name')} />
        <Field label="Имейл" type="email" autoComplete="username" required {...bind('email')} />
        <Field label="Парола (поне 8 знака)" type="password" autoComplete="new-password" required minLength={8} maxLength={72} {...bind('password')} />
        {error && <p role="alert" className="font-bold text-late">{error}</p>}
        <button className="main-btn" disabled={busy}>Създай профил</button>
      </form>
    </main>
  )
}
