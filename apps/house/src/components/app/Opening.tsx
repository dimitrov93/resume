'use client'

import { useEffect, useRef, useState } from 'react'
import { opened } from '@/lib/opening'

/** How long the house takes to build itself; with everything loaded earlier it still finishes. */
const BUILD = 1750
/** With a very slow connection the app shows what it has. */
const LONGEST = 9000
const LEAVE = 420

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const Discs = () => [0, 3, 6, 9, 12].map((down) => <i key={down} className="op-disc" style={{ '--down': `${down}px` } as React.CSSProperties} />)

/**
 * The house of the icon, folded up in 3D from its own lawn while the app loads. It is plain HTML and CSS (`op-` in globals.css),
 * so it moves before any script has arrived. `Opened` keeps it to the first page of a visit.
 */
export function Opening() {
  const [step, setStep] = useState<'build' | 'leave' | 'gone'>('build')
  const skip = useRef(() => {})
  useEffect(() => {
    let here = true
    const painted = performance.getEntriesByType('paint')[0]?.startTime ?? performance.now()
    const built = wait(Math.max(0, painted + BUILD - performance.now()))
    const tapped = new Promise<void>((resolve) => (skip.current = resolve))
    void Promise.race([Promise.all([opened, Promise.race([built, tapped])]), wait(LONGEST)]).then(async () => {
      if (here) setStep('leave')
      await wait(LEAVE)
      if (here) setStep('gone')
    })
    return () => {
      here = false
    }
  }, [])
  if (step === 'gone') return null
  return (
    <div role="status" aria-label="Вкъщи се отваря" className="opening" data-leave={step === 'leave' || undefined} onClick={() => skip.current()}>
      <div aria-hidden className="op-stage">
        <div className="op-camera">
          <div className="op-lawn"><Discs /><i className="op-path" /><i className="op-shade" /></div>
          <div className="op-wall op-back" />
          <div className="op-wall op-side op-left" />
          <div className="op-wall op-side op-right"><i className="op-window" /></div>
          <div className="op-wall op-front">
            <svg viewBox="0 0 130 142"><path pathLength={1} d="M37.7 102.7l20 20 35.6-41" /></svg>
          </div>
          <div className="op-chimney"><i /><i /><i /><i /><i /></div>
          <div className="op-roof op-roof-left"><i /><i /><i /><i /></div>
          <div className="op-roof op-roof-right"><i /><i /><i /><i /></div>
          {[0, 1, 2].map((n) => <i key={n} className="op-smoke" style={{ animationDelay: `${1.5 + n * 0.7}s` }} />)}
          {[1, 2, 3].map((n) => <i key={n} className={`op-tree op-tree-${n}`} />)}
        </div>
      </div>
      <p aria-hidden className="op-name">{[...'Вкъщи'].map((letter, n) => <span key={n} style={{ animationDelay: `${0.95 + n * 0.06}s` }}>{letter}</span>)}</p>
    </div>
  )
}

const FIRST = `try{if(sessionStorage.getItem('opened'))document.documentElement.dataset.opened='';sessionStorage.setItem('opened','1')}catch{}`
/** Runs before the first paint: a reload in the same visit (Fresh.tsx, a tapped notification) goes straight to the app. */
export const Opened = () => <script dangerouslySetInnerHTML={{ __html: FIRST }} />
