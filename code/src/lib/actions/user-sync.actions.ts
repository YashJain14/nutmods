'use server'

import { auth, clerkClient } from '@clerk/nextjs/server'
import connectDB from '@/lib/database'
import { User } from '@/models'

// Utility function to serialize user data for client components
function serializeUser(user: any) {
  if (!user) return null
  return {
    ...user,
    _id: user._id?.toString?.() || user._id
  }
}

export async function syncUserFromClerk(clerkId?: string) {
  try {
    console.log('🔄 Starting user sync process...')
    await connectDB()
    
    // Use provided clerkId or get from auth
    let userId = clerkId
    if (!userId) {
      const { userId: authUserId } = await auth()
      userId = authUserId || undefined
    }

    if (!userId) {
      console.log('❌ No user ID available')
      return { success: false, error: 'No user ID available' }
    }

    console.log('👤 Syncing user with ID:', userId)

    const client = await clerkClient()
    const clerkUser = await client.users.getUser(userId)

    if (!clerkUser) {
      console.log('❌ User not found in Clerk')
      return { success: false, error: 'User not found in Clerk' }
    }

    const email = clerkUser.emailAddresses[0]?.emailAddress
    const username = clerkUser.username || undefined

    console.log('📧 Clerk user data:', { email, username })

    if (!email) {
      console.log('❌ No email found for user')
      return { success: false, error: 'No email found for user' }
    }

    // Check if user already exists
    const existingUser = await User.findOne({ clerkId: userId })
    console.log('🔍 Existing user check:', existingUser ? 'Found' : 'Not found')

    if (existingUser) {
      console.log('🔄 Updating existing user...')
      console.log('📊 Existing user data:', { 
        year: existingUser.year, 
        major: existingUser.major,
        hasYear: !!existingUser.year,
        hasMajor: !!existingUser.major
      })
      
      // Update existing user with latest Clerk data (only email/username, preserve onboarding data)
      const updatedUser = await User.findOneAndUpdate(
        { clerkId: userId },
        {
          email,
          ...(username && { username }),
          // Keep existing onboarding data if it exists
          ...(existingUser.name && { name: existingUser.name }),
          ...(existingUser.year && { year: existingUser.year }),
          ...(existingUser.major && { major: existingUser.major }),
        },
        { new: true, lean: true }
      )

      console.log('✅ User updated successfully')
      const needsOnboarding = !existingUser.year || !existingUser.major
      console.log('🎯 Needs onboarding:', needsOnboarding)

      return { 
        success: true, 
        data: serializeUser(updatedUser),
        isNewUser: false,
        needsOnboarding
      }
    } else {
      console.log('🆕 Creating new user...')
      // Create new user (name will be set during onboarding)
      const newUser = await User.create({
        clerkId: userId,
        email,
        name: email?.split('@')[0] || 'User', // Temporary name until onboarding
        username: username || `user_${userId.slice(-8)}`,
        // Year and major will be set during onboarding
      })

      console.log('✅ New user created successfully:', newUser._id)

      return { 
        success: true, 
        data: serializeUser(newUser.toObject()),
        isNewUser: true,
        needsOnboarding: true
      }
    }
  } catch (error: any) {
    console.error('User sync error:', error)
    return { 
      success: false, 
      error: `Failed to sync user: ${error.message}` 
    }
  }
}

export async function ensureUserExists(clerkId?: string) {
  try {
    const result = await syncUserFromClerk(clerkId)
    
    if (!result.success) {
      throw new Error(result.error)
    }

    return result.data
  } catch (error: any) {
    console.error('Error ensuring user exists:', error)
    throw error
  }
}

export async function updateUserOnboardingData(clerkId: string, data: {
  name?: string
  year?: number
  major?: string
}) {
  try {
    console.log('📝 Updating user onboarding data...')
    console.log('👤 User ID:', clerkId)
    console.log('📊 Data to update:', data)
    
    await connectDB()

    // First, check if user exists
    const existingUser = await User.findOne({ clerkId })
    if (!existingUser) {
      console.log('❌ User not found for onboarding update')
      return { success: false, error: 'User not found' }
    }

    console.log('📋 Before update - existing user:', {
      name: existingUser.name,
      year: existingUser.year,
      major: existingUser.major
    })

    const updatedUser = await User.findOneAndUpdate(
      { clerkId },
      {
        ...data,
        // Update timestamp
        updatedAt: new Date()
      },
      { 
        new: true,
        runValidators: true,
        lean: true
      }
    )

    if (!updatedUser) {
      console.log('❌ Failed to update user')
      return { success: false, error: 'User not found' }
    }

    console.log('✅ User updated successfully!')
    if (updatedUser && typeof updatedUser === 'object' && !Array.isArray(updatedUser)) {
      console.log('📋 After update:', {
        name: (updatedUser as any)?.name || 'N/A',
        year: (updatedUser as any)?.year || 'N/A',
        major: (updatedUser as any)?.major || 'N/A'
      })
    }

    return { 
      success: true, 
      data: serializeUser(updatedUser)
    }
  } catch (error: any) {
    console.error('❌ Error updating user onboarding data:', error)
    return { 
      success: false, 
      error: `Failed to update user: ${error.message}` 
    }
  }
}

export async function getUserWithSync(clerkId: string) {
  try {
    console.log('🔍 Getting user with sync:', clerkId)
    // First try to get user from database
    await connectDB()
    let user = await User.findOne({ clerkId }).lean()

    // If user doesn't exist, sync from Clerk
    if (!user) {
      console.log('👤 User not found, syncing from Clerk...')
      const syncResult = await syncUserFromClerk(clerkId)
      if (syncResult.success) {
        user = syncResult.data
      } else {
        return { success: false, error: syncResult.error }
      }
    }

    console.log('✅ User found/synced successfully')
    return { 
      success: true, 
      data: serializeUser(user)
    }
  } catch (error: any) {
    console.error('❌ Error getting user with sync:', error)
    return { 
      success: false, 
      error: `Failed to get user: ${error.message}` 
    }
  }
}

// Utility function to get user or throw error (for use in server actions)
export async function requireUser(clerkId?: string) {
  let userId = clerkId
  if (!userId) {
    const { auth } = await import('@clerk/nextjs/server')
    const authResult = await auth()
    userId = authResult.userId || undefined
  }

  if (!userId) {
    throw new Error('User not authenticated')
  }

  const result = await getUserWithSync(userId)
  if (!result.success) {
    throw new Error(result.error || 'Failed to get user')
  }

  return result.data
}