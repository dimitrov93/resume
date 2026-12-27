'use client'

import { useState } from 'react'
import { showInstallDialog, useInstallWay } from '@/lib/install'
import { Icon } from './Icon'
import { Sheet } from './ui'

const HIDDEN = 'house-install-hidden'
const isHidden = () => {
  try {
    return localStorage.getItem(HIDDEN) === '1'
  } catch {
    return false
  }
}

const Step = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <li className="flex gap-3">
    <span className="grid size-9 shrink-0 place-items-center rounded-2xl bg-mist font-black text-pine">{n}</span>
    <span className="min-w-0 flex-1 pt-1.5">{children}</span>
  </li>
)

function Steps({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="Сложи на телефона" onClose={onClose}>
      <ol className="grid gap-4">
        <Step n={1}>
          Докосни <b>Сподели</b> <Icon name="share" size={22} className="inline align-[-4px] text-pine" /> в лентата на браузъра. Ако го няма, първо докосни трите точки <Icon name="dots" size={22} className="inline align-[-6px] text-pine" />
        </Step>
        <Step n={2}>
          Плъзни надолу и избери <b>Add to Home Screen</b> (Добавяне към началния екран) <Icon name="add-box" size={22} className="inline align-[-4px] text-pine" />
        </Step>
        <Step n={3}>
          Остави „Open as Web App“ включено, ако го има, и докосни <b>Add</b> (Добави).
        </Step>
      </ol>
      <p className="mt-4 text-[15px] leading-5 text-soft">Първия път от иконката ще трябва да влезеш пак с Google.</p>
      <button onClick={onClose} className="main-btn mt-4">Разбрах</button>
    </Sheet>
  )
}

/** On the home page it can be closed for good; in "Дом" it stays until the app is installed. */
export function Install({ closable = false }: { closable?: boolean }) {
  const way = useInstallWay()
  const [steps, setSteps] = useState(false)
  const [closed, setClosed] = useState(false)
  if (way === 'none' || (closable && (closed || isHidden()))) return null

  const close = () => {
    try {
      localStorage.setItem(HIDDEN, '1')
    } catch {}
    setClosed(true)
  }
  return (
    <section aria-label="Инсталиране" className="mt-4 flex items-center gap-1 rounded-[24px] bg-honey-tint p-2">
      <button onClick={() => (way === 'dialog' ? void showInstallDialog() : setSteps(true))} className="press flex min-h-14 min-w-0 flex-1 items-center gap-3 pl-1.5 text-left">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sun"><Icon name="add-box" /></span>
        <span className="min-w-0">
          <span className="block font-black">Сложи на телефона</span>
          <span className="block text-[15px] leading-5 text-honey-ink">Отваря се от иконка, като приложение</span>
        </span>
      </button>
      {closable && <button aria-label="Скрий" onClick={close} className="press grid size-11 shrink-0 place-items-center text-honey-ink"><Icon name="close" size={20} weight={2.8} /></button>}
      {steps && <Steps onClose={() => setSteps(false)} />}
    </section>
  )
}
