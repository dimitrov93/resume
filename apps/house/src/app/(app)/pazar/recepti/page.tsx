'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { AddToList } from '@/components/AddToList'
import { ByAisle, Chosen, ChosenRow } from '@/components/Chosen'
import { Icon } from '@/components/Icon'
import { ItemSheet } from '@/components/ItemSheet'
import { Portions } from '@/components/Portions'
import { PazarTabs } from '@/components/PazarTabs'
import { Products, SearchBar, SearchField, ToList } from '@/components/Products'
import { AddButton, Area, Chips } from '@/components/ui'
import { useStore } from '@/lib/store'
import { MEALS, type Item, type Meal, type Recipe, type RecipeItem } from '@/lib/types'
import { showMoney, totalOf } from '@/lib/units'
import { useCatalogScroll } from '@/lib/useCatalogScroll'
import { useProductSettings } from '@/lib/useProductSettings'

const products = (n: number) => `${n} ${n === 1 ? 'продукт' : 'продукта'}`
/** The cost, unless most of the products have no price and the sum would mislead. */
const costly = (items: Item[]) => (items.filter((i) => i.price !== null).length * 2 > items.length ? totalOf(items) : 0)
const portions = (n: number) => `${n} ${n === 1 ? 'порция' : 'порции'}`

/** A recipe is saved from the first moment, so products can be added at once; the name can come later. */
const UNNAMED = 'Нова рецепта'
/** The recipe started last on this device. If nothing was written in it, it goes away on the way back. */
let started: { id: string; opened: boolean } | null = null

/** The name, right in the title. */
function NameField({ recipe }: { recipe: Recipe }) {
  const { editSoon } = useStore()
  const [draft, setDraft] = useState<string | null>(null)
  const change = (text: string) => {
    setDraft(text)
    const name = text.trim()
    editSoon('recipes', recipe.id, { name: name ? name.charAt(0).toUpperCase() + name.slice(1) : UNNAMED })
  }
  return <input aria-label="Име на рецептата" autoComplete="off" enterKeyHint="done" maxLength={40} placeholder="Име на рецептата" value={draft ?? (recipe.name === UNNAMED ? '' : recipe.name)} onChange={(e) => change(e.target.value)} onBlur={() => setDraft(null)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="field mt-1 text-[22px]! font-black" />
}

/** How to cook it. Closed until someone wants it. */
function Cooking({ recipe }: { recipe: Recipe }) {
  const { editSoon } = useStore()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  if (!open && !recipe.notes)
    return (
      <button onClick={() => setOpen(true)} className="press mt-3 flex min-h-13 w-full items-center gap-2 rounded-[18px] bg-mist px-4 text-left font-extrabold text-pine">
        <Icon name="plus" size={20} weight={3} />Приготвяне <span className="font-bold text-soft">по желание</span>
      </button>
    )
  return (
    <div className="mt-4">
      <Area label="Приготвяне" autoFocus={open && !recipe.notes} maxLength={5000} placeholder="Стъпките, времето и градусите" value={draft ?? recipe.notes} onChange={(e) => { setDraft(e.target.value); editSoon('recipes', recipe.id, { notes: e.target.value }) }} onBlur={() => { setDraft(null); setOpen(false) }} />
    </div>
  )
}

function RecipePage({ recipe }: { recipe: Recipe }) {
  const { data, add, edit, editSoon, remove, say } = useStore()
  const { switchRecipeUnit } = useProductSettings()
  const router = useRouter()
  const { catalog, deep, toTop } = useCatalogScroll()
  const [q, setQ] = useState('')
  const [sheet, setSheet] = useState<RecipeItem | 'list' | null>(null)
  const items = data.recipe_items.filter((i) => i.recipe_id === recipe.id)
  const total = totalOf(items)
  const searching = !!q.trim()

  const setAmount = (item: RecipeItem, amount: number) => {
    if (amount) return editSoon('recipe_items', item.id, { amount })
    void remove('recipe_items', item.id)
    say(`Махнато: ${item.name}`, () => void add('recipe_items', item))
  }
  const setServings = (servings: number) => editSoon('recipes', recipe.id, { servings })
  const drop = async () => {
    if (confirm(`Да изтрия ли „${recipe.name}“? Това не може да се върне.`) && (await remove('recipes', recipe.id))) router.replace('/pazar/recepti')
  }
  return (
    <main className="page pt-0! [overflow-anchor:none]">
      <SearchBar>
        <Link href="/pazar/recepti" aria-label="Всички рецепти" className="press grid size-12 shrink-0 place-items-center rounded-2xl bg-white"><Icon name="back" size={22} weight={2.6} /></Link>
        <SearchField value={q} onChange={setQ} />
      </SearchBar>
      {searching ? (
        <p className="mx-1 truncate text-[15px] leading-5 text-soft">Към рецепта „{recipe.name}“</p>
      ) : (
        <>
          <h1 className="sr-only">{recipe.name}</h1>
          <NameField recipe={recipe} />
          <div className="mt-3 ml-1 flex items-center justify-between gap-3">
            <span>
              <span className="block font-extrabold">{portions(recipe.servings)}</span>
              {costly(items) > 0 && <span className="block text-[15px] leading-5 text-soft">около {showMoney(costly(items) / recipe.servings)} на порция</span>}
            </span>
            <Portions value={recipe.servings} onChange={setServings} />
          </div>
          <div className="mt-3"><Chips label="Хранене" options={(Object.keys(MEALS) as Meal[]).map((value) => ({ value, label: MEALS[value] }))} value={recipe.meal} onPick={(meal) => void edit('recipes', recipe.id, { meal: meal === recipe.meal ? null : meal })} /></div>
          {items.length > 0 ? (
            <Chosen title="Продукти" items={items}>
              <ByAisle items={items}>{(i) => <ChosenRow key={i.id} item={i} onOpen={() => setSheet(i)} onAmount={(n) => setAmount(i, n)} onUnit={(u) => void switchRecipeUnit(i, u)} />}</ByAisle>
              <div className="p-2.5 pt-2"><button onClick={() => setSheet('list')} className="press flex h-13 w-full items-center justify-center gap-2 rounded-[16px] bg-sun text-[17px] font-black"><Icon name="basket" size={22} />Направи списък за пазар</button></div>
            </Chosen>
          ) : (
            <p className="mx-1 mt-4 text-soft">Избери продуктите отдолу или ги напиши в търсачката.</p>
          )}
          <Cooking recipe={recipe} />
          <h2 className="mx-1 mt-8 text-[24px]!">Добави продукти</h2>
        </>
      )}
      <div ref={catalog}>
        <Products target={{ recipe: recipe.id }} q={q} />
      </div>
      {!searching && <button onClick={() => void drop()} className="press mb-16 h-11 w-full font-extrabold text-late">Изтрий рецептата</button>}
      {(searching || deep) && <ToList label="Към рецептата" count={items.length} total={total} onClick={() => { setQ(''); toTop(!searching) }} />}
      {sheet === 'list' && <AddToList name={recipe.name} items={items} servings={recipe.servings} onClose={() => setSheet(null)} />}
      {sheet && typeof sheet === 'object' && <ItemSheet item={sheet} onClose={() => setSheet(null)} />}
    </main>
  )
}

function Recipes() {
  const { data, add, remove } = useStore()
  const router = useRouter()
  const id = useSearchParams().get('id')
  const [sheet, setSheet] = useState<Recipe | null>(null)
  const [only, setOnly] = useState<Meal | null>(null)
  const open = data.recipes.find((r) => r.id === id)
  const empty = data.recipes.find((r) => r.id === started?.id && r.name === UNNAMED && !r.notes && !data.recipe_items.some((i) => i.recipe_id === r.id))?.id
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
  const meals = [...(Object.keys(MEALS) as Meal[]), null].map((meal) => ({ meal, recipes: data.recipes.filter((r) => (r.meal ?? null) === meal) })).filter((m) => m.recipes.length && (!only || m.meal === only))
  const itemsOf = (r: Recipe) => data.recipe_items.filter((i) => i.recipe_id === r.id)

  return (
    <main className="page">
      <PazarTabs at="/pazar/recepti" />
      <div className="mt-3 ml-1 flex items-center justify-between gap-3">
        <h1>Рецепти</h1>
        <AddButton label="Нова рецепта" floating={false} onClick={start} />
      </div>
      {data.recipes.length ? (
        <>
          {data.recipes.some((r) => r.meal) && (
            <div role="group" aria-label="Хранене" className="-mx-[18px] mt-3 flex gap-2 overflow-x-auto px-[18px] pb-1 [scrollbar-width:none]">
              {([null, ...Object.keys(MEALS)] as (Meal | null)[]).map((meal) => (
                <button key={meal ?? 'all'} aria-pressed={meal === only} onClick={() => setOnly(meal)} className="press h-11 shrink-0 rounded-2xl bg-white px-4 text-[16px] font-extrabold whitespace-nowrap aria-pressed:bg-pine aria-pressed:text-white">
                  {meal ? MEALS[meal] : 'Всички'}
                </button>
              ))}
            </div>
          )}
          {meals.map(({ meal, recipes }) => (
            <section key={meal ?? 'none'}>
              {data.recipes.some((r) => r.meal) && <h2 className="mx-1 mt-5">{meal ? MEALS[meal] : 'Други'} <span className="text-soft">{recipes.length}</span></h2>}
              <ul className="mt-2 grid gap-2.5">
                {recipes.map((r) => {
                  const items = itemsOf(r)
                  const total = costly(items)
                  return (
                    <li key={r.id} className="flex items-center gap-2 rounded-[24px] bg-white p-2 pl-4">
                      <Link href={`/pazar/recepti?id=${r.id}`} className="press min-w-0 flex-1 py-2">
                        <span className="block text-[18px] leading-6 font-extrabold break-words">{r.name}</span>
                        <span className="block text-[15px] leading-5 text-soft">{[portions(r.servings), items.length ? products(items.length) : 'няма продукти', total > 0 && `около ${showMoney(total)}`].filter(Boolean).join(', ')}</span>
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
