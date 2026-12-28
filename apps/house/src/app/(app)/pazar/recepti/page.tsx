'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { Icon } from '@/components/Icon'
import { AddToList } from '@/components/shopping/AddToList'
import { PazarTabs } from '@/components/shopping/PazarTabs'
import { RecipePage } from '@/components/shopping/RecipePage'
import { AddButton, Pill, PillRow } from '@/components/ui'
import { itemsOfRecipe } from '@/lib/items'
import { useStore } from '@/lib/store'
import { keysOf, products } from '@/lib/text'
import { MEALS, UNNAMED, portions, type Meal, type Recipe } from '@/lib/types'
import { aboutTotal } from '@/lib/units'

/** The recipe started last on this device. If nothing was written in it, it goes away on the way back. */
let started: { id: string; opened: boolean } | null = null

function Recipes() {
  const { data, add, remove } = useStore()
  const router = useRouter()
  const id = useSearchParams().get('id')
  const [sheet, setSheet] = useState<Recipe | null>(null)
  const [only, setOnly] = useState<Meal | null>(null)
  const itemsOf = (r: Recipe) => itemsOfRecipe(data, r.id)
  const grouped = data.recipes.some((r) => r.meal)
  const open = data.recipes.find((r) => r.id === id)
  const empty = data.recipes.find((r) => r.id === started?.id && r.name === UNNAMED && !r.notes && !itemsOf(r).length)?.id
  useEffect(() => {
    // The page opens a moment after the recipe is made, so wait until it has been open.
    if (started && id === started.id) started.opened = true
    if (id || !empty || !started?.opened) return
    started = null
    void remove('recipes', empty)
  }, [id, empty, remove])
  const start = () => {
    const recipe = crypto.randomUUID()
    started = { id: recipe, opened: false }
    void add('recipes', { id: recipe, name: UNNAMED, servings: 4, meal: only })
    router.push(`/pazar/recepti?id=${recipe}`)
  }
  if (open) return <RecipePage key={open.id} recipe={open} />
  const meals = [...keysOf(MEALS), null].map((meal) => ({ meal, recipes: data.recipes.filter((r) => (r.meal ?? null) === meal) })).filter((m) => m.recipes.length && (!only || m.meal === only))

  return (
    <main className="page">
      <PazarTabs at="/pazar/recepti" />
      <div className="mt-3 ml-1 flex items-center justify-between gap-3">
        <h1>Рецепти</h1>
        <AddButton label="Нова рецепта" floating={false} onClick={start} />
      </div>
      {data.recipes.length ? (
        <>
          {grouped && (
            <PillRow label="Хранене">
              {[null, ...keysOf(MEALS)].map((meal) => <Pill key={meal ?? 'all'} on={meal === only} onPick={() => setOnly(meal)}>{meal ? MEALS[meal] : 'Всички'}</Pill>)}
            </PillRow>
          )}
          {meals.map(({ meal, recipes }) => (
            <section key={meal ?? 'none'}>
              {grouped && <h2 className="mx-1 mt-5">{meal ? MEALS[meal] : 'Други'} <span className="text-soft">{recipes.length}</span></h2>}
              <ul className="mt-2 grid gap-2.5">
                {recipes.map((r) => {
                  const items = itemsOf(r)
                  return (
                    <li key={r.id} className="card flex items-center gap-2 p-2 pl-4">
                      <Link href={`/pazar/recepti?id=${r.id}`} className="press min-w-0 flex-1 py-2">
                        <span className="block text-[18px] leading-6 font-extrabold break-words">{r.name}</span>
                        <span className="note block">{[portions(r.servings), items.length ? products(items.length) : 'няма продукти', aboutTotal(items)].filter(Boolean).join(', ')}</span>
                      </Link>
                      {items.length > 0 && <button aria-label={`Направи списък от ${r.name}`} onClick={() => setSheet(r)} className="press flex h-12 shrink-0 items-center gap-1.5 rounded-2xl bg-sun px-3.5 text-[16px] font-black"><Icon name="basket" size={20} />Списък</button>}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
          {only && !meals.length && <p className="mx-1 mt-4 text-soft">Няма рецепти тук. С плюса правиш нова.</p>}
        </>
      ) : (
        <p className="mx-1 mt-3 text-soft">Запиши рецепта с продуктите ѝ и после с едно докосване ги прати в списък за пазаруване.</p>
      )}
      {sheet && <AddToList name={sheet.name} items={itemsOf(sheet)} servings={sheet.servings} onClose={() => setSheet(null)} />}
    </main>
  )
}

export default function RecipesPage() {
  return (
    <Suspense>
      <Recipes />
    </Suspense>
  )
}
