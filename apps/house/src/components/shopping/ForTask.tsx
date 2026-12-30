'use client'

import { Icon } from '@/components/Icon'
import { useStore } from '@/lib/store'
import { listFor } from '@/lib/taskRows'

/** The list in Задачи that a product is for, if there is one. */
export function ForTask({ item }: { item: string }) {
  const { data } = useStore()
  const task = listFor(data, item)
  return task && (
    <span className="mt-0.5 inline-flex max-w-full items-center gap-1 rounded-[9px] bg-honey-tint py-0.5 pr-2 pl-1.5 text-[14px] leading-[18px] font-extrabold text-honey-ink">
      <Icon name="tasks" size={15} weight={2.6} className="shrink-0" />
      <span className="sr-only">За списъка </span>
      <span className="truncate">{task.title}</span>
    </span>
  )
}
