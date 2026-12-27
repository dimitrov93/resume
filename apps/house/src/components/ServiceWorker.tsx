'use client'

import { useEffect } from 'react'
import '@/lib/install'

export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') navigator.serviceWorker?.register('/sw.js').catch(() => {})
  }, [])
  return null
}
