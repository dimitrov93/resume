'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { AddToList } from '@/components/AddToList'
import { ByAisle, Chosen, ChosenRow } from '@/components/Chosen'
import { Icon } from '@/components/Icon'
import { ItemSheet } from '@/components/ItemSheet'
import { PazarTabs } from '@/components/PazarTabs'
import { Products, SearchBar, SearchField, ToList } from '@/components/Products'
import { AddButton, Area, Field, Sheet, SheetForm } from '@/components/ui'
import { useStore } from '@/lib/store'
import type { Recipe, RecipeItem } from '@/lib/types'
import { showMoney, totalOf } from '@/lib/units'
import { useCatalogScroll } from '@/lib/useCatalogScroll'
import { useProductSettings } from '@/lib/useProductSettings'

const products = (n: number) => `${n} ${n === 1 ? 'продукт' : 'продукта'}`
const portions = (n: number) => `${n} ${n === 1 ? 'порция' : 'порции'}`

function RecipeSheet({ recipe, onClose, onGone }: { recipe?: Recipe; onClose: () => void; onGone?: () => void }) {
  const { add, edit, remove, say } = useStore()
  const router = useRouter()
  const [name, setName] = useState(recipe?.name ?? '')
  const [servings, setServings] = useState(String(recipe?.servings ?? 4))
  const [notes, setNotes] = useState(recipe?.notes ?? '')
  const save = async () => {
    const clean = name.trim()
    const people = Number(servings)
    if (!clean || !Number.isInteger(people) || people < 1 || people > 99) {
      say(clean ? 'Порциите са от 1 до 99.' : 'Напиши име на рецептата.')
      return false
    }
    const row = { name: clean.charAt(0).toUpperCase() + clean.slice(1), servings: people, notes: notes.trim() }
    if (recipe) return edit('recipes', recipe.id, row)
    const id = await add('recipes', row)
    if (id) router.push(`/pazar/recepti?id=${id}`)
    return !!id
  }
  const drop = async () => {
    const ok = await remove('recipes', recipe!.id)
    if (ok) onGone?.()
    return ok
  }
  return (
    <Sheet title={recipe ? 'Рецепта' : 'Нова рецепта'} onClose={onClose}>
      <SheetForm save={save} remove={recipe && drop} label={recipe ? 'Запиши' : 'Продължи с продуктите'}>
        <Field label="Име" autoFocus={!recipe} placeholder="например Мусака" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="За колко порции" inputMode="numeric" maxLength={2} value={servings} onChange={(e) => setServings(e.target.value)} />
        <Area label="Приготвяне" placeholder="не е нужно" maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </SheetForm>
    </Sheet>
  )
}

function RecipePage({ recipe }: { recipe: Recipe }) {
  const { data, add, editSoon, remove, say } = useStore()
  const { switchRecipeUnit } = useProductSettings()
  const router = useRouter()
  const { catalog, deep, toTop } = useCatalogScroll()
  const [q, setQ] = useState('')
  const [sheet, setSheet] = useState<RecipeItem | 'edit' | 'list' | null>(null)
  const items = data.recipe_items.filter((i) => i.recipe_id === recipe.id)
  const total = totalOf(items)
  const searching = !!q.trim()

  const setAmount = (item: RecipeItem, amount: number) => {
    if (amount) return editSoon('recipe_items', item.id, { amount })
    void remove('recipe_items', item.id)
    say(`Махнато: ${item.name}`, () => void add('recipe_items', item))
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
          <div className="mx-1 mt-1 flex min-h-11 items-center justify-between gap-3">
            <h1 className="min-w-0 break-words">{recipe.name}</h1>
            <button aria-label="Промени рецептата" onClick={() => setSheet('edit')} className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-mist text-pine"><Icon name="pencil" size={22} /></button>
          </div>
          <p className="mx-1 text-soft">{portions(recipe.servings)}{total > 0 && `, около ${showMoney(total / recipe.servings)} на порция`}</p>
          {items.length > 0 ? (
            <Chosen title="Продукти" items={items}>
              <ByAisle items={items}>{(i) => <ChosenRow key={i.id} item={i} onOpen={() => setSheet(i)} onAmount={(n) => setAmount(i, n)} onUnit={(u) => void switchRecipeUnit(i, u)} />}</ByAisle>
              <div className="p-2.5 pt-2"><button onClick={() => setSheet('list')} className="press flex h-13 w-full items-center justify-center gap-2 rounded-[16px] bg-sun text-[17px] font-black"><Icon name="basket" size={22} />Направи списък за пазар</button></div>
            </Chosen>
          ) : (
            <p className="mx-1 mt-4 text-soft">Добави продуктите за рецептата: избери отдолу или ги напиши в търсачката.</p>
          )}
          {recipe.notes && (
            <section>
              <h2 className="mx-1 mt-6 mb-2">Приготвяне</h2>
              <p className="rounded-[24px] bg-white p-4 break-words whitespace-pre-line">{recipe.notes}</p>
            </section>
          )}
          <h2 className="mx-1 mt-8 text-[24px]!">Добави продукти</h2>
        </>
      )}
      <div ref={catalog}>
        <Products target={{ recipe: recipe.id }} q={q} />
      </div>
      {(searching || deep) && <ToList label="Към рецептата" count={items.length} total={total} onClick={() => { setQ(''); toTop(!searching) }} />}
      {sheet === 'edit' && <RecipeSheet recipe={recipe} onClose={() => setSheet(null)} onGone={() => router.replace('/pazar/recepti')} />}
      {sheet === 'list' && <AddToList name={recipe.name} items={items} servings={recipe.servings} onClose={() => setSheet(null)} />}
      {sheet && typeof sheet === 'object' && <ItemSheet item={sheet} onClose={() => setSheet(null)} />}
    </main>
  )
}

function Recipes() {
  const { data } = useStore()
  const id = useSearchParams().get('id')
  const [sheet, setSheet] = useState<Recipe | 'new' | null>(null)
  const open = data.recipes.find((r) => r.id === id)
  if (open) return <RecipePage key={open.id} recipe={open} />
  const itemsOf = (r: Recipe) => data.recipe_items.filter((i) => i.recipe_id === r.id)

  return (
    <main className="page">
      <PazarTabs at="/pazar/recepti" />
      <h1 className="mx-1 mt-3">Рецепти</h1>
      {data.recipes.length ? (
        <ul className="mt-3 grid gap-2.5">
          {data.recipes.map((r) => {
            const items = itemsOf(r)
            const total = totalOf(items)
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
      ) : (
        <p className="mx-1 mt-3 text-soft">Запиши рецепта с продуктите ѝ и после с едно докосване ги прати в списък за пазаруване.</p>
      )}
      <AddButton label="Нова рецепта" onClick={() => setSheet('new')} />
      {sheet === 'new' && <RecipeSheet onClose={() => setSheet(null)} />}
      {sheet && sheet !== 'new' && <AddToList name={sheet.name} items={itemsOf(sheet)} servings={sheet.servings} onClose={() => setSheet(null)} />}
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
