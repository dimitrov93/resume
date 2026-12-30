'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useHomes } from '@/lib/homes'
import { Icon } from '@/components/Icon'

const HIDDEN = (home: string) => `alone-hidden:${home}`
const isHidden = (home: string) => {
  try {
    return localStorage.getItem(HIDDEN(home)) === '1'
  } catch {
    return false
  }
}

/** With one person in the household: a word about inviting the others, until it is closed. */
export function Alone() {
  const { home } = useHomes()
  const [hidden, setHidden] = useState(() => !home || isHidden(home.id))
  if (hidden || !home || home.people.length > 1 || home.role !== 'owner') return null
  const hide = () => {
    try {
      localStorage.setItem(HIDDEN(home.id), '1')
    } catch {}
    setHidden(true)
  }
  return (
    <section className="card relative mt-4 p-[18px]">
      <button aria-label="Скрий" onClick={hide} className="press absolute top-2 right-2 grid size-11 place-items-center text-soft"><Icon name="close" size={18} weight={2.6} /></button>
      <h2 className="pr-10">Засега си само ти</h2>
      <p className="mt-1 mb-3.5">Покани и другите, за да виждате едно и също.</p>
      <Link href="/profil/hora?pokani=1" className="main-btn grid place-items-center">Покани човек</Link>
    </section>
  )
}
