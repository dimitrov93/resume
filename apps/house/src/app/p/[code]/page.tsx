'use client'

import { useParams, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { keepInvite } from '@/lib/homes'

/** The link of an invitation. The app looks at it once the person has signed in. */
export default function InvitePage() {
  const { code } = useParams<{ code: string }>()
  const router = useRouter()
  useEffect(() => {
    if (/^[0-9a-f]{32}$/.test(code)) keepInvite(code)
    router.replace('/')
  }, [code, router])
  return null
}
