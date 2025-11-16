"use client"

import { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from '@clerk/nextjs'

interface UserData {
  _id: string
  clerkId: string
  email: string
  name: string
  username: string
}

interface UserContextType {
  user: UserData | null
  mongoId: string | null
  loading: boolean
}

const UserContext = createContext<UserContextType>({
  user: null,
  mongoId: null,
  loading: true,
})

export function UserProvider({ children }: { children: React.ReactNode }) {
  const { userId, isLoaded } = useAuth()
  const [user, setUser] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchUser = async () => {
      if (!isLoaded) return
      
      if (!userId) {
        setUser(null)
        setLoading(false)
        return
      }

      try {
        const response = await fetch('/api/user/me')
        if (response.ok) {
          const userData = await response.json()
          // console.log(userData);
          setUser(userData)
        } else {
          setUser(null)
        }
      } catch (error) {
        console.error('Error fetching user:', error)
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    fetchUser()
  }, [userId, isLoaded])

  return (
    <UserContext.Provider value={{ user, mongoId: user?._id || null, loading }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  const context = useContext(UserContext)
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider')
  }
  return context
}
