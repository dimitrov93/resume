'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ReceiptCat } from '@/components/receipts/ReceiptCat'
import { Bar, Loading } from '@/components/ui'
import { nextTime } from '@/lib/dates'
import { AI_TASKS, aiUrl } from '@/lib/items'
import { supabase } from '@/lib/supabase'
import { many } from '@/lib/text'

type Left = { left: number; top: number; again: string }

/** How many times the AI can still be asked today, for a receipt, a list or tasks. */
export function AiLeft() {
  const [ai, setAi] = useState<Left | 'failed' | null>(null)
  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase.rpc('ai_left')
      // A number that is already on the screen is better than none.
      setAi((old) => (error || !data ? (old ?? 'failed') : (data as Left)))
    }
    const onShow = () => document.visibilityState === 'visible' && void load()
    void load()
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [])

  if (!ai) return <Loading className="card h-[330px]" />
  if (ai === 'failed') return <p className="card p-4 text-soft">Не можах да проверя колко питания остават. Провери връзката.</p>
  const { left, top, again } = ai
  return (
    <div className="card p-4">
      <div className="mx-auto max-w-[250px]"><ReceiptCat big={String(left)} /></div>
      <p className="mt-2 text-center text-[20px] leading-[26px] font-black">
        {left === 0 ? 'Питанията за днес свършиха' : `Още ${many(left, 'питане', 'питания')} за днес`}
      </p>
      <div className="mt-3 flex"><Bar value={left / top} late={left < top / 10} /></div>
      <p className="note mt-2 text-center">Едно питане е една бележка, един списък или едно казване на задачи. Домакинството има {top} на ден, за всички в него. Броячът тръгва отначало {nextTime(again)}.</p>
      {left > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link href="/pazar/belezhka" className="soft-btn col-span-2 grid h-12 place-items-center">Снимай бележка</Link>
          <Link href={aiUrl(null)} className="soft-btn grid h-12 place-items-center">Кажи списък</Link>
          <Link href={AI_TASKS} className="soft-btn grid h-12 place-items-center">Кажи задача</Link>
        </div>
      )}
    </div>
  )
}
