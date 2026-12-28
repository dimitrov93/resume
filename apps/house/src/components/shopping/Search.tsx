import { Icon } from '@/components/Icon'

export function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative min-w-0 flex-1">
      <Icon name="search" size={22} weight={2.6} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-soft" />
      <input type="text" enterKeyHint="search" autoComplete="off" autoCorrect="off" aria-label="Търси продукт" value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} placeholder="Търси продукт" className="field pr-13! pl-12!" />
      {value && (
        <button aria-label="Изчисти търсенето" onClick={() => onChange('')} className="press absolute top-1/2 right-1.5 grid size-11 -translate-y-1/2 place-items-center text-soft"><Icon name="close" size={20} weight={3} /></button>
      )}
    </div>
  )
}

/** Stays at the top while the page scrolls. */
export const SearchBar = ({ children }: { children: React.ReactNode }) => (
  <div className="sticky top-0 z-20 -mx-[18px] flex items-center gap-3 bg-ground px-[18px] pt-[calc(env(safe-area-inset-top)+10px)] pb-2.5">{children}</div>
)
