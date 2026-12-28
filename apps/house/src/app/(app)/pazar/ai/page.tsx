'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Ask } from '@/components/ai/Ask'
import { DraftRows } from '@/components/ai/DraftRows'
import { Finding } from '@/components/ai/Finding'
import { Picks } from '@/components/ai/Picks'
import { BackLink } from '@/components/ui'
import { listDrafts, type Draft } from '@/lib/drafts'
import { aiUrl, allLists, basketUrl, draftUrl, listUrl } from '@/lib/items'
import { listToMake } from '@/lib/newList'
import { readList } from '@/lib/readList'
import { useStore } from '@/lib/store'
import { products } from '@/lib/text'
import { useAddPicks } from '@/lib/useAddPicks'
import { useDrafts } from '@/lib/useDrafts'
import { useWishes } from '@/lib/useWishes'

const EXAMPLES = ['Два литра мляко и хляб от Lidl', 'Milka с лешници от Billa и кило банани', 'Продукти за мусака, най-евтините', 'Списък за Нова година: шампанско и ядки', 'Памперси от dm и кафе от Kaufland']
const STEPS = ['Мисля какво каза…', 'Обикалям магазините…', 'Сравнявам цените…', 'Пълня кошницата…', 'Още малко…']

function AiSteps() {
  const { data, me, say, remove } = useStore()
  const { findAll } = useWishes()
  const addPicks = useAddPicks()
  const router = useRouter()
  const params = useSearchParams()
  const list = data.shopping_lists.find((l) => l.id === params.get('list'))
  const listId = list?.id ?? null
  const draft = useDrafts(listDrafts).find((d) => d.id === params.get('chernova'))
  /** What is being understood now; null when nothing is. */
  const [said, setSaid] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [problem, setProblem] = useState('')
  /** The draft whose words are being corrected; the next answer takes its place. */
  const [redo, setRedo] = useState<Draft | null>(null)
  const turn = useRef(0)
  const here = useRef(false)
  useEffect(() => {
    here.current = true
    return () => void (here.current = false)
  }, [])
  const at = said !== null ? 'finding' : draft && draft !== redo ? 'picks' : 'ask'
  useEffect(() => { window.scrollTo(0, 0) }, [at])

  const cancel = () => {
    turn.current++
    setSaid(null)
  }
  const read = async (what: File | string) => {
    const mine = ++turn.current
    const gone = () => mine !== turn.current
    setProblem('')
    setSaid(typeof what === 'string' ? what : '')
    const names = allLists(data).map((l) => l.name)
    const heard = await readList(what, names)
    if (gone()) return
    if (typeof heard === 'string') {
      setProblem(heard)
      return setSaid(null)
    }
    const picks = await findAll(heard.items)
    if (gone()) return
    // From here on nothing is lost: when the page was left meanwhile, or saving fails, the draft is in Пазар.
    const next: Draft = { id: redo?.id ?? crypto.randomUUID(), heard: heard.heard, named: heard.list?.trim() || null, listId, picks }
    if (picks.length) listDrafts.keep(me, next)
    const name = listToMake(heard, names)
    if (name && here.current) {
      const id = await addPicks({ name }, picks)
      if (id) {
        listDrafts.drop(me, next.id)
        say(picks.length ? `Готов е списък „${name}“ с ${products(picks.length)}.` : `Готов е списък „${name}“. Още е празен.`, () => {
          if (picks.length) listDrafts.keep(me, next)
          void remove('shopping_lists', id)
          router.replace(picks.length ? draftUrl(next.id, listId) : listUrl(null))
        })
        if (here.current) router.replace(basketUrl(id))
        return
      }
    }
    if (!here.current) return
    setSaid(null)
    setRedo(null)
    if (picks.length) router.replace(draftUrl(next.id, listId))
  }

  return (
    <main className="page">
      <div className="flex items-center gap-3">
        <BackLink href={listUrl(listId)} label="Назад към пазара" />
        <h1 className="text-[28px]! leading-8!">{at === 'picks' ? 'Намерих това' : 'Какво да купим?'}</h1>
      </div>
      {at === 'ask' && list && <p className="mx-1 mt-3 text-center text-soft">Ще го добавя в „{list.name}“</p>}
      {at === 'ask' && (
        <>
          <Ask label="Какво да купим" examples={EXAMPLES} action="Намери продуктите" text={text} onText={setText} problem={problem} onProblem={setProblem} onSaid={(what) => void read(what)} />
          <DraftRows onOpen={() => setRedo(null)} className="mt-6" />
        </>
      )}
      {at === 'finding' && (
        <>
          <Finding steps={STEPS} said={said ?? ''} />
          <button onClick={cancel} className="press mt-4 h-12 w-full font-extrabold text-soft">Откажи</button>
        </>
      )}
      {at === 'picks' && draft && (
        <Picks
          key={draft.id}
          draft={draft}
          onAgain={() => {
            setText(draft.heard)
            setRedo(draft)
          }}
          onDrop={() => {
            listDrafts.drop(me, draft.id)
            say('Черновата е изтрита.', () => listDrafts.keep(me, draft))
            router.replace(aiUrl(listId))
          }}
          onSaved={(id) => router.push(basketUrl(id))}
        />
      )}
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
