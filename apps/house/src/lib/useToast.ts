'use client'

import { useCallback, useEffect, useState } from 'react'

export type Toast = { id: number; text: string; undo?: () => void }

export function useToast() {
  const [toast, setToast] = useState<Toast | null>(null)
  const say = useCallback((text: string, undo?: () => void) => {
    setToast({ id: Date.now(), text, undo: undo && (() => { setToast(null); undo() }) })
  }, [])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(timer)
  }, [toast])
  return { toast, say }
}
