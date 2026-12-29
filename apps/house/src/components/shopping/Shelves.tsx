import { RECEIPTS } from '@/lib/bought'
import { GROUPS, OFFERS, PHARMACY } from '@/lib/catalog'

/** The shelf with everything, one group after another. */
export const ALL = 'all'
const LEAF = 'text-leaf-ink'
const SKY = 'text-sky-ink'
const CORAL = 'text-coral-ink'
const HONEY = 'text-honey-ink'
/** A drawing and its colour for every group in catalog.ts. */
const LOOKS: Record<string, [string, string]> = {
  [ALL]: ['text-pine', 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z'],
  [OFFERS]: [CORAL, 'M20 12l-8 8-8-8V4h8zM8.5 8.5h.1'],
  [RECEIPTS]: [LEAF, 'M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21zM9 8h6M9 12h6'],
  fruit: [LEAF, 'M12 8c-3-3-8-1-8 5s4 8 6 8c1 0 1-.5 2-.5s1 .5 2 .5c2 0 6-2 6-8s-5-8-8-5zM12 8c0-3 1-5 3-6'],
  dairy: [SKY, 'M8 3h8v4l2 4v10H6V11l2-4zM6 13h12M8 7h8'],
  meat: [CORAL, 'M3 12c4-6 11-6 14 0-3 6-10 6-14 0zM17 12l4-4v8zM8 11h.1'],
  bread: [HONEY, 'M4 11c-2-4 2-6 5-6h6c3 0 7 2 5 6l-1 1v7H5v-7zM10 9v3M14 9v3'],
  pantry: [HONEY, 'M7 3h10v3H7zM8 6c-3 2-2 5-2 8v7h12v-7c0-3 1-6-2-8M6 12h12M6 17h12'],
  frozen: [SKY, 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5l2.5 2 2.5-2M9.5 19.5l2.5-2 2.5 2'],
  sweets: [CORAL, 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM7.5 9.5 3 7v10l4.5-2.5M16.5 9.5 21 7v10l-4.5-2.5'],
  coffee: [HONEY, 'M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 11h2a2 2 0 0 1 0 5h-2M9 3v2M13 3v2'],
  drinks: [SKY, 'M10 2h4v5l3 4v10H7V11l3-4zM7 14h10'],
  home: [SKY, 'M9 4h7l2 3h-6v3H9zM9 10h4l2 4v7H7v-7zM19 4h1M20 7h1'],
  hygiene: [SKY, 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9 15a3 3 0 0 0 3 3'],
  baby: [CORAL, 'M9 9h6l2 4v8H7v-8zM8 9h8M10 9c0-2 .5-3 .5-5h3c0 2 .5 3 .5 5M7 16h4'],
  [PHARMACY]: [LEAF, 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'],
  toys: [CORAL, 'M4 10h16v10H4zM7 10V6h3v4M14 10V6h3v4M4 15h16'],
  party: [HONEY, 'M12 3a5 6 0 0 1 0 12 5 6 0 0 1 0-12zM12 15l-1.5 2h3zM12 17c0 2-2 2-1 4M10 7c.3-.8 1-1.3 1.8-1.5'],
  school: [SKY, 'M6 10a6 6 0 0 1 12 0v11H6zM9 4V3h6v1M9 14h6v4H9zM9.5 9.5h5'],
  other: [LEAF, 'M12 12c-3 0-5 3-5 5s2 3 5 3 5-1 5-3-2-5-5-5zM5 11h.1M9.5 6.5h.1M14.5 6.5h.1M19 11h.1'],
}

export const RECEIPT_SHELF = { id: RECEIPTS, name: 'От бележки' }
export const SHELVES = [{ id: OFFERS, name: 'Промоции' }, ...GROUPS]

const Drawing = ({ id, size, className = LOOKS[id][0] }: { id: string; size: number; className?: string }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className={className}><path d={LOOKS[id][1]} /></svg>
)

export const Shelves = ({ onOpen }: { onOpen: (id: string) => void }) => (
  <ul className="grid grid-cols-3 gap-2.5">
    {SHELVES.map(({ id, name }) => (
      <li key={id}>
        <button onClick={() => onOpen(id)} className="press flex h-[98px] w-full flex-col items-center justify-center gap-1.5 rounded-[22px] bg-white px-1.5 text-center text-[15px] leading-[18px] font-extrabold">
          <Drawing id={id} size={32} />
          {name}
        </button>
      </li>
    ))}
  </ul>
)

/** The shelves in one row to swipe through, above their products. */
export const ShelfRow = ({ shelves, open, onOpen }: { shelves: { id: string; name: string }[]; open: string; onOpen: (id: string) => void }) => (
  <ul aria-label="Рафтове" className="-mx-[18px] flex gap-2 overflow-x-auto px-[18px] py-3 [scrollbar-width:none]">
    {shelves.map(({ id, name }) => (
      <li key={id} className="shrink-0">
        <button aria-pressed={id === open} onClick={() => onOpen(id)} className="press flex h-[78px] w-[84px] flex-col items-center justify-center gap-1 rounded-[22px] bg-white px-1 text-center text-[14px] leading-4 font-extrabold aria-pressed:bg-pine aria-pressed:text-white">
          <Drawing id={id} size={28} className={id === open ? 'text-honey' : undefined} />
          {name}
        </button>
      </li>
    ))}
  </ul>
)
