'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { Icon } from '@/components/Icon'
import { AddToList } from '@/components/shopping/AddToList'
import { PazarHeader } from '@/components/shopping/PazarHeader'
import { RecipePage } from '@/components/shopping/RecipePage'
import { itemsOfRecipe, recipeUrl } from '@/lib/items'
import { useStore } from '@/lib/store'
import { keysOf, products } from '@/lib/text'
import { MEALS, UNNAMED, portions, type Recipe } from '@/lib/types'
import { aboutTotal } from '@/lib/units'

/** The recipe started last on this device. If nothing was written in it, it goes away on the way back. */
let started: { id: string; opened: boolean } | null = null

function Recipes() {
  const { data, add, remove } = useStore()
  const router = useRouter()
  const id = useSearchParams().get('id')
  const [sheet, setSheet] = useState<Recipe | null>(null)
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
    void add('recipes', { id: recipe, name: UNNAMED, servings: 4 })
    router.push(recipeUrl(recipe))
  }
  if (open) return <RecipePage key={open.id} recipe={open} />
  const meals = [...keysOf(MEALS), null].map((meal) => ({ meal, recipes: data.recipes.filter((r) => (r.meal ?? null) === meal) })).filter((m) => m.recipes.length)

  return (
    <main className="page">
      <PazarHeader title="Рецепти" at="/pazar/recepti" />
      {!data.recipes.length && <p className="mx-1 mt-4 text-soft">Запиши рецепта с продуктите ѝ и после с едно докосване ги прати в списък за пазаруване.</p>}
      {meals.map(({ meal, recipes }) => (
        <section key={meal ?? 'none'}>
          {grouped && <h2 className="mx-1 mt-5 mb-2">{meal ? MEALS[meal] : 'Други'}</h2>}
          <ul className={`card px-4 py-1 ${grouped ? '' : 'mt-3.5'}`}>
            {recipes.map((r) => {
              const items = itemsOf(r)
              return (
                <li key={r.id} className="flex items-center gap-3 border-t-2 border-ground first:border-0">
                  <Link href={recipeUrl(r.id)} className="press min-h-[72px] min-w-0 flex-1 content-center py-2">
                    <span className="block text-[18px] leading-6 font-extrabold break-words">{r.name}</span>
                    <span className="note block">{[portions(r.servings), items.length ? aboutTotal(items) || products(items.length) : 'няма продукти'].join(', ')}</span>
                  </Link>
                  {items.length > 0 && <button aria-label={`${r.name} в списъка`} onClick={() => setSheet(r)} className="soft-btn h-11 shrink-0 px-3.5 text-[16px]">В списъка</button>}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <div className="foot"><button onClick={start} className="main-btn flex items-center justify-center gap-2.5"><Icon name="plus" weight={3} />Нова рецепта</button></div>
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
