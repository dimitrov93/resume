import { Icon } from '@/components/Icon'

export function SearchField({ value, onChange, hint = 'Какво ти трябва?' }: { value: string; onChange: (value: string) => void; hint?: string }) {
  return (
    <div className="relative min-w-0 flex-1">
      <Icon name="search" size={22} weight={2.6} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-soft" />
      <input type="text" enterKeyHint="search" autoComplete="off" autoCorrect="off" aria-label="Търси продукт" value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} placeholder={hint} className="field pr-13! pl-12!" />
      {value && (
        <button aria-label="Изчисти търсенето" onClick={() => onChange('')} className="press absolute top-1/2 right-1.5 grid size-11 -translate-y-1/2 place-items-center text-soft"><Icon name="close" size={20} weight={3} /></button>
      )}
    </div>
  )
}
