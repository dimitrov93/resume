'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ReceiptCat } from '@/components/receipts/ReceiptCat'
import { Bar, Loading } from '@/components/ui'
import { nextTime } from '@/lib/dates'
import { supabase } from '@/lib/supabase'

type Left = { left: number; top: number; again: string }

/** How many receipts the AI can still read today. */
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
  if (ai === 'failed') return <p className="card p-4 text-soft">Не можах да проверя колко четения остават. Провери връзката.</p>
  const { left, top, again } = ai
  return (
    <div className="card p-4">
      <div className="mx-auto max-w-[250px]"><ReceiptCat big={String(left)} /></div>
      <p className="mt-2 text-center text-[20px] leading-[26px] font-black">
        {left === 0 ? 'Четенията за днес свършиха' : left === 1 ? 'Още 1 бележка за днес' : `Още ${left} бележки за днес`}
      </p>
      <div className="mt-3 flex"><Bar value={left / top} late={left < top / 10} /></div>
      <p className="note mt-2 text-center">Безплатни са {top} на ден. Броячът тръгва отначало {nextTime(again)}.</p>
      {left > 0 && <Link href="/pazar/belezhka" className="soft-btn mt-4 grid h-12 place-items-center">Снимай бележка</Link>}
    </div>
  )
}
