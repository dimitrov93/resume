import { Icon } from '@/components/Icon'

export function Portions({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <span className="flex shrink-0 items-center rounded-2xl bg-pine text-white">
      <button type="button" aria-label="По-малко порции" disabled={value <= 1} onClick={() => onChange(value - 1)} className="press grid size-11 place-items-center disabled:opacity-40"><Icon name="minus" size={20} weight={3} /></button>
      <span aria-live="polite" className="min-w-8 text-center font-black">{value}</span>
      <button type="button" aria-label="Повече порции" disabled={value >= 99} onClick={() => onChange(value + 1)} className="press grid size-11 place-items-center disabled:opacity-40"><Icon name="plus" size={20} weight={3} /></button>
    </span>
  )
}
