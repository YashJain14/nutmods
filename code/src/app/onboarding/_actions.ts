'use server'

import { auth } from '@clerk/nextjs/server'
import { syncUserFromClerk } from '@/lib/actions/user-sync.actions'

export async function ensureUserSynced() {
  try {
    // console.log('🔄 Client-side user sync initiated...')
    const { userId } = await auth()
    
    if (!userId) {
      // console.log('❌ No authenticated user for sync')
      return { success: false, error: 'No authenticated user' }
    }

    // console.log('👤 Syncing user from client action:', userId)
    const result = await syncUserFromClerk(userId)
    // console.log('📊 Client sync result:', { 
    //   success: result.success, 
    //   isNewUser: result.isNewUser, 
    //   needsOnboarding: result.needsOnboarding 
    // })
    
    return result
  } catch (error: any) {
    console.error('❌ Error ensuring user sync:', error)
    return {
      success: false,
      error: 'Failed to sync user data'
    }
  }
}