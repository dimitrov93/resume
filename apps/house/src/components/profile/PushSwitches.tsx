'use client'

import { Switch } from '@/components/app/ReminderSheet'
import type { PushKind } from '@/lib/push'
import { useHomes } from '@/lib/homes'
import { keysOf } from '@/lib/text'
import { usePush } from '@/lib/usePush'

const KINDS: Record<PushKind, { title: string; note: string }> = {
  tasks: { title: 'Напомняния за задачи', note: 'В часа, който избереш в задачата' },
  cars: { title: 'Срокове на коли и документи', note: 'Преди да изтекат, както е избрано по-долу' },
  pets: { title: 'Грижи за любимците', note: 'В деня за капки, хапче или ваксина' },
  kids: { title: 'Деца', note: 'Време за тръгване, лекар, лекарства и ваксини' },
  prices: { title: 'Нови цени всяка сутрин', note: 'Малко след 8 ч.' },
}
const PROBLEMS = {
  blocked: 'Известията са спрени от телефона. Пусни ги за „Вкъщи“ в настройките му.',
  install: 'На iPhone работят само от иконката на началния екран. Отвори приложението от нея.',
  none: 'Този браузър не може да получава известия.',
}

export function PushSwitches() {
  const { push, busy, flip } = usePush()
  const { mine, home } = useHomes()
  const several = (mine?.homes.filter((h) => !h.deleted_at).length ?? 0) > 1
  if (push && push.phone !== 'ready') return <p className="card px-4 py-3.5">{PROBLEMS[push.phone]}</p>
  return (
    <>
      <div className="card divide-y-2 divide-ground">
        {keysOf(KINDS).map((kind) => {
          const on = !!push?.[kind]
          return (
            <button key={kind} role="switch" aria-checked={on} disabled={busy || !push} onClick={() => void flip(kind)} className="press flex min-h-[72px] w-full items-center gap-3 px-4 py-3 text-left">
              <span className="min-w-0 flex-1">
                <span className="block font-black">{KINDS[kind].title}</span>
                <span className="note block">{KINDS[kind].note}</span>
              </span>
              <Switch on={on} faded={busy || !push} />
            </button>
          )
        })}
      </div>
      <p className="note mx-1 mt-2">{several ? `Важи за „${home?.name}“ на този телефон. За другите домакинства и телефони се включват отделно.` : 'Важи за този телефон. На другия се включват отделно.'}</p>
    </>
  )
}
