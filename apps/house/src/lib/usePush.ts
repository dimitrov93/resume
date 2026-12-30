import { useEffect, useState } from 'react'
import { pushState, turnOff, turnOn, type PushKind, type PushState } from './push'
import { useStore } from './store'

/** The notifications of this phone; `push` is null until they are known. */
export function usePush() {
  const { say } = useStore()
  const [push, setPush] = useState<PushState | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const check = () => void pushState().then(setPush)
    check()
    // The permission may have been changed in the phone's settings.
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])
  const isOn = (kind?: PushKind) => !!push && (kind ? push[kind] : push.prices || push.tasks || push.cars || push.pets || push.kids)
  /** Without a kind it is for all of them. */
  const flip = async (kind?: PushKind) => {
    if (busy || !push) return
    setBusy(true)
    const next = await (isOn(kind) ? turnOff(kind) : turnOn(kind))
    setBusy(false)
    if (next) setPush(next)
    else say('Не стана. Провери връзката и опитай пак.')
    return next
  }
  return { push, busy, flip, on: isOn() }
}
