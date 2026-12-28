'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { PhotoPick } from '@/components/receipts/PhotoPick'
import { Reading } from '@/components/receipts/Reading'
import { ReceiptCat } from '@/components/receipts/ReceiptCat'
import { Review } from '@/components/receipts/Review'
import { BackLink } from '@/components/ui'
import { shrink } from '@/lib/files'
import { readReceipt } from '@/lib/readReceipt'
import type { Receipt } from '@/lib/receipt'
import { useStore } from '@/lib/store'

type Step = { at: 'start'; problem?: string } | { at: 'reading'; photo: string } | { at: 'review'; receipt: Receipt }

function ReceiptSteps() {
  const { say } = useStore()
  const router = useRouter()
  const trip = useSearchParams().get('trip')
  const [step, setStep] = useState<Step>({ at: 'start' })
  const [photos, setPhotos] = useState<File[]>([])
  const url = useRef('')
  useEffect(() => () => URL.revokeObjectURL(url.current), [])

  const read = async (files: File[]) => {
    URL.revokeObjectURL(url.current)
    url.current = URL.createObjectURL(files[0])
    setStep({ at: 'reading', photo: url.current })
    window.scrollTo(0, 0)
    const small = await Promise.all(files.map(shrink))
    setPhotos(small)
    const result = await readReceipt(small)
    setStep(typeof result === 'string' ? { at: 'start', problem: result } : { at: 'review', receipt: result })
  }

  return (
    <main className="page">
      <div className="flex items-center gap-3">
        <BackLink href="/pazar/istoriya" label="Назад към историята" />
        <h1 className="text-[28px]! leading-8!">Касова бележка</h1>
      </div>
      {step.at === 'start' && (
        <>
          <div className="mt-4"><ReceiptCat /></div>
          {step.problem ? (
            <p role="alert" className="mx-1 mt-3 text-center font-extrabold text-coral-ink">{step.problem}</p>
          ) : (
            <p className="mx-1 mt-3 text-center">Снимай я и ще препиша магазина, датата, продуктите и сумата. Ти само проверяваш и записваш.</p>
          )}
          <PhotoPick label="Избери снимка" className="main-btn mt-5" onPick={(files) => void read(files)} />
          {step.problem && photos.length > 0 && <button onClick={() => void read(photos)} className="soft-btn mt-2 h-12 w-full">Опитай пак със същата</button>}
          <p className="note mt-4 text-center">Дългата бележка снимай на части, до 4 снимки, и ги избери наведнъж. Снимките се четат от Gemini на Google.</p>
        </>
      )}
      {step.at === 'reading' && <Reading photo={step.photo} />}
      {step.at === 'review' && (
        <Review
          receipt={step.receipt}
          photos={photos}
          trip={trip}
          onAgain={() => setStep({ at: 'start' })}
          onSaved={() => {
            say('Бележката е в „История“.')
            router.push('/pazar/istoriya')
          }}
        />
      )}
    </main>
  )
}

export default function ReceiptPage() {
  return (
    <Suspense>
      <ReceiptSteps />
    </Suspense>
  )
}
