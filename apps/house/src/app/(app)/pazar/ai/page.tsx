'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Ask } from '@/components/ai/Ask'
import { Finding } from '@/components/ai/Finding'
import { Picks } from '@/components/ai/Picks'
import { BackLink } from '@/components/ui'
import { allLists, basketUrl, listUrl } from '@/lib/items'
import { readList } from '@/lib/readList'
import { useStore } from '@/lib/store'
import { useWishes, type Pick } from '@/lib/useWishes'

type Step = { at: 'ask' } | { at: 'finding'; said: string } | { at: 'picks'; found: Pick[]; named: string | null }

function AiSteps() {
  const { data } = useStore()
  const { findAll } = useWishes()
  const router = useRouter()
  const asked = useSearchParams().get('list')
  const listId = data.shopping_lists.find((l) => l.id === asked)?.id ?? null
  const [step, setStep] = useState<Step>({ at: 'ask' })
  const [text, setText] = useState('')
  const [problem, setProblem] = useState('')
  const turn = useRef(0)
  useEffect(() => { window.scrollTo(0, 0) }, [step.at])

  const back = () => {
    turn.current++
    setStep({ at: 'ask' })
  }
  const read = async (said: File | string) => {
    const mine = ++turn.current
    setProblem('')
    setStep({ at: 'finding', said: typeof said === 'string' ? said : '' })
    const heard = await readList(said, allLists(data).map((l) => l.name))
    if (mine !== turn.current) return
    if (typeof heard === 'string') {
      setProblem(heard)
      return back()
    }
    // What was said can be corrected by hand.
    if (typeof said !== 'string') setText(heard.heard)
    const found = await findAll(heard.items)
    if (mine === turn.current) setStep({ at: 'picks', found, named: heard.list })
  }

  return (
    <main className="page">
      <div className="flex items-center gap-3">
        <BackLink href={listUrl(listId)} label="Назад към пазара" />
        <h1 className="text-[28px]! leading-8!">{step.at === 'picks' ? 'Намерих това' : 'Какво да купим?'}</h1>
      </div>
      {step.at === 'ask' && <Ask text={text} onText={setText} problem={problem} onProblem={setProblem} onSaid={(said) => void read(said)} />}
      {step.at === 'finding' && (
        <>
          <Finding said={step.said} />
          <button onClick={back} className="press mt-4 h-12 w-full font-extrabold text-soft">Откажи</button>
        </>
      )}
      {step.at === 'picks' && <Picks found={step.found} heard={text} named={step.named} listId={listId} onAgain={back} onSaved={(id) => router.push(basketUrl(id))} />}
    </main>
  )
}

export default function AiPage() {
  return (
    <Suspense>
      <AiSteps />
    </Suspense>
  )
}
