'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { AddToList } from '@/components/shopping/AddToList'
import { Chosen } from '@/components/shopping/Chosen'
import { ItemSheet } from '@/components/shopping/ItemSheet'
import { Portions } from '@/components/shopping/Portions'
import { Products, ToList } from '@/components/shopping/Products'
import { SearchBar, SearchField } from '@/components/shopping/Search'
import { Area, BackLink, Chips, confirmDelete } from '@/components/ui'
import { itemsOfRecipe } from '@/lib/items'
import { useStore } from '@/lib/store'
import { cap, optionsOf } from '@/lib/text'
import { MEALS, UNNAMED, portions, type Recipe, type RecipeItem } from '@/lib/types'
import { aboutTotal, fairTotal, showMoney } from '@/lib/units'
import { useCatalogScroll } from '@/lib/useCatalogScroll'
import { useProductSettings } from '@/lib/useProductSettings'
import { useSetAmount } from '@/lib/useSetAmount'

/** The name, right in the title. */
function NameField({ recipe }: { recipe: Recipe }) {
  const { editSoon } = useStore()
  const [draft, setDraft] = useState<string | null>(null)
  const change = (text: string) => {
    setDraft(text)
    const name = text.trim()
    editSoon('recipes', recipe.id, { name: cap(name) || UNNAMED })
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

/** One recipe: its products, how to cook it and where to find more products. */
export function RecipePage({ recipe }: { recipe: Recipe }) {
  const { data, edit, editSoon, remove } = useStore()
  const setAmount = useSetAmount('recipe_items')
  const { switchRecipeUnit } = useProductSettings()
  const router = useRouter()
  const { catalog, deep, toTop } = useCatalogScroll()
  const [q, setQ] = useState('')
  const [sheet, setSheet] = useState<RecipeItem | 'list' | null>(null)
  const items = itemsOfRecipe(data, recipe.id)
  const searching = !!q.trim()

  const setServings = (servings: number) => editSoon('recipes', recipe.id, { servings })
  const drop = async () => {
    if (confirmDelete(`Да изтрия ли „${recipe.name}“?`) && (await remove('recipes', recipe.id))) router.replace('/pazar/recepti')
  }
  return (
    <main className="page pt-0! [overflow-anchor:none]">
      <SearchBar>
        <BackLink href="/pazar/recepti" label="Всички рецепти" />
        <SearchField value={q} onChange={setQ} />
      </SearchBar>
      {searching ? (
        <p className="note mx-1 truncate">Към рецепта „{recipe.name}“</p>
      ) : (
        <>
          <h1 className="sr-only">{recipe.name}</h1>
          <NameField recipe={recipe} />
          <div className="mt-3 ml-1 flex items-center justify-between gap-3">
            <span>
              <span className="block font-extrabold">{portions(recipe.servings)}</span>
              {fairTotal(items) > 0 && <span className="note block">около {showMoney(fairTotal(items) / recipe.servings)} на порция</span>}
            </span>
            <Portions value={recipe.servings} onChange={setServings} />
          </div>
          <div className="mt-3"><Chips label="Хранене" options={optionsOf(MEALS)} value={recipe.meal} onPick={(meal) => void edit('recipes', recipe.id, { meal: meal === recipe.meal ? null : meal })} /></div>
          {items.length > 0 ? (
            <Chosen title="Продукти" items={items} onOpen={setSheet} onAmount={setAmount} onUnit={(i, unit) => void switchRecipeUnit(i, unit)} action="Направи списък за пазар" onAction={() => setSheet('list')} />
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
      {!searching && <button onClick={() => void drop()} className="delete-btn mb-16">Изтрий рецептата</button>}
      {(searching || deep) && <ToList label="Към рецептата" count={items.length} total={aboutTotal(items)} onClick={() => { setQ(''); toTop(!searching) }} />}
      {sheet === 'list' && <AddToList name={recipe.name} items={items} servings={recipe.servings} onClose={() => setSheet(null)} />}
      {sheet && typeof sheet === 'object' && <ItemSheet item={sheet} onClose={() => setSheet(null)} />}
    </main>
  )
}
