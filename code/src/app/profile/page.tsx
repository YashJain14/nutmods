"use client"

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function ProfilePage() {
  const router = useRouter()

  useEffect(() => {
    if (router) {
      router.replace('/profile/threads')
    }
  }, [router])

  return null
}