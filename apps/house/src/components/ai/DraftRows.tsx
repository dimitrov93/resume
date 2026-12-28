'use client'

import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { TwoLines } from '@/components/ui'
import { draftTitle } from '@/lib/drafts'
import { draftUrl } from '@/lib/items'
import { products } from '@/lib/text'
import { useDrafts } from '@/lib/useDrafts'

/** The drafts, with a dashed edge so that nobody takes them for lists. */
export function DraftRows({ onOpen, className = '' }: { onOpen?: () => void; className?: string }) {
  const drafts = useDrafts().filter((d) => d.picks.length)
  if (!drafts.length) return null
  return (
    <ul className={`grid gap-2 ${className}`}>
      {drafts.map((d) => (
        <li key={d.id}>
          <Link href={draftUrl(d.id, d.listId)} onClick={onOpen} className="press flex min-h-14 items-center gap-3 rounded-[20px] border-2 border-dashed border-honey-ink/50 bg-honey-tint px-3.5 py-2 text-left">
            <Icon name="mic" size={22} className="shrink-0 text-honey-ink" />
            <TwoLines title={<span className="line-clamp-1">{draftTitle(d)}</span>} note={<span className="text-honey-ink">Чернова, {products(d.picks.length)}</span>} />
            <Icon name="down" size={18} weight={2.8} className="shrink-0 -rotate-90 text-honey-ink" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
