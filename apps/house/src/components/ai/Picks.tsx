'use client'

import { useEffect, useRef, useState } from 'react'
import { PickSheet } from '@/components/ai/PickSheet'
import { Icon } from '@/components/Icon'
import { Stepper } from '@/components/shopping/Stepper'
import { StoreLogo } from '@/components/shopping/StoreLogo'
import { Chips } from '@/components/ui'
import { CHAINS } from '@/lib/catalog'
import { listDrafts, type Draft } from '@/lib/drafts'
import { allLists } from '@/lib/items'
import { isAbout, sourceOf } from '@/lib/source'
import { useStore } from '@/lib/store'
import { nameFor, sameName } from '@/lib/newList'
import { products } from '@/lib/text'
import { aboutTotal, convert, costOf, showMoney, type Unit } from '@/lib/units'
import { useAddPicks } from '@/lib/useAddPicks'
import { useWishes, type Pick } from '@/lib/useWishes'

const NEW = 'new'

/** What was found, to be looked over before it goes on a list. Every change stays in the draft. */
export function Picks({ draft, onAgain, onDrop, onSaved }: { draft: Draft; onAgain: () => void; onDrop: () => void; onSaved: (list: string | null) => void }) {
  const { heard, named } = draft
  const { data, me, say } = useStore()
  const { find, choose, priced } = useWishes()
  const addPicks = useAddPicks()
  const [picks, setPicks] = useState(draft.picks)
  const lists = allLists(data)
  const listId = lists.find((l) => l.id === draft.listId)?.id ?? null
  const meant = named ? lists.find((l) => sameName(l.name, named)) : undefined
  const newName = nameFor(meant ? null : named)
  const [list, setList] = useState<string | null>(named ? (meant ? meant.id : NEW) : listId)
  const [open, setOpen] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)

  const saved = useRef(false)
  const done = useRef(false)
  const first = useRef(draft)
  useEffect(() => {
    if (!done.current && picks !== first.current.picks) listDrafts.keep(me, { ...first.current, picks })
  }, [me, picks])

  // Only when the list is on the screen, or this page would jump back to its beginning.
  useEffect(() => () => { if (saved.current) listDrafts.drop(me, first.current.id) }, [me])

  const put = (id: string, change: (old: Pick) => Pick) => setPicks((old) => old.map((p) => (p.id === id ? change(p) : p)))
  const drop = (id: string) => {
    const at = picks.findIndex((p) => p.id === id)
    const gone = picks[at]
    setPicks((old) => old.filter((p) => p.id !== id))
    say(`Махнато: ${gone.product.title}`, () => setPicks((old) => [...old.slice(0, at), gone, ...old.slice(at)]))
  }
  const changeUnit = async (pick: Pick, unit: Unit) => {
    const next = { ...pick, unit, amount: convert(pick.amount, pick.unit, unit) }
    put(pick.id, () => next)
    const { price, price_from } = await priced(next)
    // The person may have changed something else meanwhile.
    put(pick.id, (old) => (old.unit === unit && old.product.key === pick.product.key ? { ...old, price, price_from } : old))
  }

  const save = async () => {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    const id = await addPicks(list === NEW ? { name: newName } : { id: list }, picks)
    busy.current = false
    setSaving(false)
    if (id === undefined) return
    say(picks.length === 1 ? 'Добавен е 1 продукт.' : `Добавени са ${products(picks.length)}.`)
    done.current = saved.current = true
    onSaved(id)
  }

  const editing = picks.find((p) => p.id === open)
  const total = aboutTotal(picks)
  return (
    <>
      {heard && (
        <button onClick={onAgain} className="press mt-4 flex w-full items-center gap-3 rounded-[20px] bg-chip px-4 py-3 text-left">
          <span className="line-clamp-3 min-w-0 flex-1 text-[16px] leading-[22px]">„{heard}“</span>
          <Icon name="pencil" size={18} weight={2.6} className="shrink-0 text-pine" />
          <span className="sr-only">Промени</span>
        </button>
      )}
      {picks.length ? (
        <section aria-label="Намерени продукти" className="card mt-3 px-4 py-1">
          <ul className="divide-y-2 divide-ground">
            {picks.map((p, i) => {
              const cost = costOf(p)
              const from = cost === null ? '' : sourceOf(p.price_from)
              const elsewhere = p.store && from.startsWith('от') && from !== `от ${CHAINS[p.store]}`
              return (
                <li key={p.id} className="till-row flex min-h-[68px] items-center gap-3 py-2" style={{ animationDelay: `${Math.min(i, 12) * 55}ms` }}>
                  <button aria-label={`Смени ${p.product.title}`} onClick={() => setOpen(p.id)} className="press flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left">
                    {p.store && <StoreLogo chain={p.store} size={38} />}
                    <span className="min-w-0 flex-1">
                      <span className="block font-extrabold break-words">{p.product.title}</span>
                      <span className="note block break-words">
                        {cost === null ? (p.known ? 'без цена' : `${p.store ? `Няма го в данните на ${CHAINS[p.store]}` : 'Не го намерих в магазините'}${p.options.length > 1 ? ', виж подобни' : ''}`) : <>{isAbout(p.price_from) ? 'около ' : ''}{showMoney(cost)}{from && <span className={elsewhere ? 'text-coral-ink' : ''}> {from}</span>}</>}
                      </span>
                    </span>
                  </button>
                  <Stepper name={p.product.title} amount={p.amount} unit={p.unit} onChange={(n) => (n ? put(p.id, (old) => ({ ...old, amount: n })) : drop(p.id))} onUnit={(u) => void changeUnit(p, u)} />
                </li>
              )
            })}
          </ul>
        </section>
      ) : (
        <p className="mx-1 mt-6 text-center text-soft">Махна всичко. Кажи ми нещо друго.</p>
      )}
      {picks.length > 0 && (
        <>
          <p className="note mx-1 mt-2">Докосни продукт, за да го смениш с друг.</p>
          <h2 className="mx-1 mt-5 mb-2">В кой списък?</h2>
          <Chips label="Списък" options={[...lists.map((l) => ({ value: l.id, label: l.name })), { value: NEW as string | null, label: `+ ${newName}` }]} value={list} onPick={setList} />
          <p className="note mx-1 mt-4">Ако излезеш, остава като чернова в „Пазар“.</p>
          <button onClick={() => { done.current = true; onDrop() }} className="delete-btn">Изтрий черновата</button>
        </>
      )}
      <div className="foot">
        {picks.length ? (
          <button disabled={saving} onClick={() => void save()} className="main-btn flex items-center justify-center gap-2.5"><Icon name="basket" /><span className="min-w-0 truncate">{saving ? 'Добавям…' : `Добави ${products(picks.length)}${total && `, ${total}`}`}</span></button>
        ) : (
          <button onClick={onAgain} className="main-btn">Отначало</button>
        )}
      </div>
      {editing && (
        <PickSheet
          pick={editing}
          onProduct={(product) => void choose(editing, product).then((next) => put(editing.id, () => next))}
          onStore={(store) => find({ ...editing.wish, store }, editing.id).then((next) => put(editing.id, () => next))}
          onRemove={() => drop(editing.id)}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  )
}
