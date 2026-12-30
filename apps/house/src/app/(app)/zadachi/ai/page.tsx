'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Ask } from '@/components/ai/Ask'
import { TaskDraftRows } from '@/components/ai/DraftRows'
import { Finding } from '@/components/ai/Finding'
import { SaidTasks } from '@/components/tasks/SaidTasks'
import { BackLink } from '@/components/ui'
import { hasVoice, takeVoice, taskDrafts, type TaskDraft } from '@/lib/drafts'
import { AI_TASKS, taskDraftUrl } from '@/lib/items'
import { readTasks } from '@/lib/readTasks'
import { useStore } from '@/lib/store'
import { useDrafts } from '@/lib/useDrafts'
import { useRowProducts } from '@/lib/useRowProducts'

const EXAMPLES = ['Списък за утре: храна за кучето, крушки и банани от Кауфланд', 'Утре да се обадя на майстора, напомни ми в 10', 'В събота двамата да изчистим мазето', 'Да платя тока всеки месец', 'Смяна на гумите в петък', 'Напомни ми довечера да пусна пералнята']
const STEPS = ['Мисля какво каза…', 'Гледам календара…', 'Записвам си кой какво прави…', 'Още малко…']

function AiSteps() {
  const { data, me, say } = useStore()
  const { look, rowOf } = useRowProducts()
  const router = useRouter()
  const params = useSearchParams()
  const draft = useDrafts(taskDrafts).find((d) => d.id === params.get('chernova'))
  /** What is being understood now; null when nothing is. */
  const [said, setSaid] = useState<string | null>(() => (hasVoice() ? '' : null))
  const [text, setText] = useState('')
  const [problem, setProblem] = useState('')
  /** The draft whose words are being corrected; the next answer takes its place. */
  const [redo, setRedo] = useState<TaskDraft | null>(null)
  const turn = useRef(0)
  const here = useRef(false)
  useEffect(() => {
    here.current = true
    return () => void (here.current = false)
  }, [])
  const at = said !== null ? 'finding' : draft && draft.id !== redo?.id ? 'tasks' : 'ask'
  useEffect(() => { window.scrollTo(0, 0) }, [at])

  const cancel = () => {
    turn.current++
    setSaid(null)
  }
  const read = async (what: File | string) => {
    const mine = ++turn.current
    setProblem('')
    setSaid(typeof what === 'string' ? what : '')
    const heard = await readTasks(what, me, data.members)
    if (mine !== turn.current) return
    if (typeof heard === 'string') {
      setProblem(heard)
      return setSaid(null)
    }
    const tasks = await Promise.all(heard.tasks.map(async (t) => ({
      ...t,
      rows: await Promise.all(t.rows.map(async ({ wish, ...row }) => {
        const product = wish && (await look(wish))
        return product ? rowOf(product) : row
      })),
    })))
    if (mine !== turn.current) return
    // From here on nothing is lost: when the page was left meanwhile, the draft is in Задачи.
    const next: TaskDraft = { id: redo?.id ?? crypto.randomUUID(), heard: heard.heard, tasks }
    taskDrafts.keep(me, next)
    if (!here.current) return
    setSaid(null)
    setRedo(null)
    router.replace(taskDraftUrl(next.id))
  }
  // Said in the sheet of a new task.
  const begin = useRef(read)
  useEffect(() => {
    const voice = takeVoice()
    if (voice) void begin.current(voice)
  }, [])

  return (
    <main className="page">
      <div className="flex items-center gap-3">
        <BackLink href="/zadachi" label="Назад към задачите" />
        <h1 className="text-[28px]! leading-8!">{at === 'tasks' ? 'Разбрах това' : 'Какво има за правене?'}</h1>
      </div>
      {at === 'ask' && (
        <>
          <Ask label="Какво има за правене" examples={EXAMPLES} action="Направи задачите" text={text} onText={setText} problem={problem} onProblem={setProblem} onSaid={(what) => void read(what)} />
          <TaskDraftRows onOpen={() => setRedo(null)} className="mt-6" />
        </>
      )}
      {at === 'finding' && (
        <>
          <Finding steps={STEPS} said={said ?? ''} />
          <button onClick={cancel} className="press mt-4 h-12 w-full font-extrabold text-soft">Откажи</button>
        </>
      )}
      {at === 'tasks' && draft && (
        <SaidTasks
          key={draft.id}
          draft={draft}
          onAgain={() => {
            setText(draft.heard)
            setRedo(draft)
          }}
          onDrop={() => {
            taskDrafts.drop(me, draft.id)
            say('Черновата е изтрита.', () => taskDrafts.keep(me, draft))
            router.replace(AI_TASKS)
          }}
          onSaved={() => router.replace('/zadachi')}
        />
      )}
    </main>
  )
}

export default function AiTasksPage() {
  return (
    <Suspense>
      <AiSteps />
    </Suspense>
  )
}
