'use client'

import { useState } from 'react'
import { useStore } from '@/lib/store'

/** The photos of a saved receipt; they load only when asked for. */
export function ReceiptPhotos({ paths }: { paths: string[] }) {
  const { documentUrl, say } = useStore()
  const [urls, setUrls] = useState<string[] | null>(null)
  const show = async () => {
    const found = (await Promise.all(paths.map(documentUrl))).filter((u) => u !== null)
    if (found.length) setUrls(found)
    else say('Снимката не се зареди. Провери връзката.')
  }
  if (!urls) return <button onClick={() => void show()} className="soft-btn mt-4 h-12 w-full">Виж бележката</button>
  return (
    <div className="mt-4 grid gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- a private photo with a link that expires */}
      {urls.map((url) => <img key={url} src={url} alt="Касовата бележка" className="w-full rounded-[18px] bg-line" />)}
    </div>
  )
}
