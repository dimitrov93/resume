'use client'

import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { TwoLines } from '@/components/ui'
import { draftTitle, listDrafts, taskDrafts } from '@/lib/drafts'
import { draftUrl, taskDraftUrl } from '@/lib/items'
import { products, tasks } from '@/lib/text'
import { useDrafts } from '@/lib/useDrafts'

type Row = { id: string; href: string; title: string; size: string }
type Props = { onOpen?: () => void; className?: string }

/** Drafts have a dashed edge, so that nobody takes them for something saved. */
function Rows({ rows, onOpen, className = '' }: Props & { rows: Row[] }) {
  if (!rows.length) return null
  return (
    <ul className={`grid gap-2 ${className}`}>
      {rows.map((r) => (
        <li key={r.id}>
          <Link href={r.href} onClick={onOpen} className="press flex min-h-14 items-center gap-3 rounded-[20px] border-2 border-dashed border-honey-ink/50 bg-honey-tint px-3.5 py-2 text-left">
            <Icon name="mic" size={22} className="shrink-0 text-honey-ink" />
            <TwoLines title={<span className="line-clamp-1">{r.title}</span>} note={<span className="text-honey-ink">Чернова, {r.size}</span>} />
            <Icon name="down" size={18} weight={2.8} className="shrink-0 -rotate-90 text-honey-ink" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** The products that wait to be put on a list. */
export function DraftRows(props: Props) {
  const drafts = useDrafts(listDrafts).filter((d) => d.picks.length)
  return <Rows {...props} rows={drafts.map((d) => ({ id: d.id, href: draftUrl(d.id, d.listId), title: draftTitle(d), size: products(d.picks.length) }))} />
}
/** The tasks that wait to be saved. */
export function TaskDraftRows(props: Props) {
  const drafts = useDrafts(taskDrafts).filter((d) => d.tasks.length)
  return <Rows {...props} rows={drafts.map((d) => ({ id: d.id, href: taskDraftUrl(d.id), title: d.tasks.map((t) => t.title).join(', '), size: tasks(d.tasks.length) }))} />
}
