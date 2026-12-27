'use client'

import { useEffect, useState } from 'react'
import { pushState, turnOff, turnOn, type PushState } from '@/lib/push'
import { useStore } from '@/lib/store'

const NOTES: Record<PushState, string> = {
  on: 'Идва на този телефон малко след 8 ч.',
  off: 'Включи го на всеки телефон, на който го искаш',
  blocked: 'Известията са спрени от телефона. Пусни ги за „Вкъщи“ в настройките му.',
  install: 'На iPhone работи само от иконката на началния екран. Отвори приложението от нея.',
  none: 'Този браузър не може да получава известия.',
}

export function PushSwitch() {
  const { say } = useStore()
  const [state, setState] = useState<PushState | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const check = () => void pushState().then(setState)
    check()
    // The permission may have been changed in the phone's settings.
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])
  const flip = async () => {
    setBusy(true)
    const next = await (state === 'on' ? turnOff() : turnOn())
    setBusy(false)
    if (next === 'failed') return say('Не стана. Провери връзката и опитай пак.')
    setState(next)
  }
  const on = state === 'on'
  return (
    <button role="switch" aria-checked={on} disabled={busy || (state !== 'on' && state !== 'off')} onClick={() => void flip()} className="press mt-4 flex min-h-[72px] w-full items-center gap-3 rounded-[24px] bg-white px-4 py-3 text-left">
      <span className="min-w-0 flex-1">
        <span className="block font-black">Известие всяка сутрин</span>
        <span className="block text-[15px] leading-5 text-soft">{state ? NOTES[state] : 'Проверявам телефона'}</span>
      </span>
      {(state === 'on' || state === 'off') && (
        <span aria-hidden className={`flex h-8 w-[54px] shrink-0 rounded-full p-1 transition-colors ${on ? 'bg-leaf-ink' : 'bg-edge'} ${busy ? 'opacity-60' : ''}`}>
          <span className={`size-6 rounded-full bg-white transition-transform duration-300 ease-spring ${on ? 'translate-x-[22px]' : ''}`} />
        </span>
      )}
    </button>
  )
}
