"use client"

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function ForumHomePage() {
  const router = useRouter() // Initialize Next.js router for navigation

  useEffect(() => {
    // Redirect users from /forum to /forum/courses immediately when the component loads
    if (router) {
      router.replace('/forum/courses')
    }
  }, [router]) // Dependency array ensures the effect runs once when router is available

  return null
}