'use server'

import { auth, clerkClient } from '@clerk/nextjs/server'
import { syncUserFromClerk, updateUserOnboardingData } from './user-sync.actions'

export async function completeOnboarding(formData: FormData) {
  const { userId } = await auth()

  console.log('🚀 Starting onboarding completion process...')
  console.log('👤 User ID:', userId)

  if (!userId) {
    console.log('❌ No logged in user')
    return { success: false, error: 'No logged in user' }
  }

  try {
    const name = formData.get('name') as string
    const yearString = formData.get('year') as string
    const year = parseInt(yearString)
    const major = formData.get('major') as string

    console.log('📝 Form data received:', {
      name,
      yearString,
      year,
      major,
      yearType: typeof year,
      isValidYear: !isNaN(year)
    })

    // Validate required fields
    if (!name || !year || !major) {
      console.log('❌ Missing required fields:', { name: !!name, year: !!year, major: !!major })
      return { success: false, error: 'All fields are required' }
    }

    // Validate year
    if (year < 1 || year > 4) {
      console.log('❌ Invalid year:', year)
      return { success: false, error: 'Year must be between 1 and 4' }
    }

    console.log('✅ Validation passed')

    // Ensure user exists in database (sync from Clerk if needed)
    console.log('🔄 Syncing user from Clerk...')
    const syncResult = await syncUserFromClerk(userId)
    if (!syncResult.success) {
      console.log('❌ User sync failed:', syncResult.error)
      return { success: false, error: syncResult.error }
    }
    console.log('✅ User sync completed')

    // Update user with onboarding data
    console.log('📝 Updating user onboarding data...')
    const updateResult = await updateUserOnboardingData(userId, {
      name,
      year,
      major
    })

    if (!updateResult.success) {
      console.log('❌ User update failed:', updateResult.error)
      return { success: false, error: updateResult.error }
    }
    console.log('✅ User data updated successfully')

    // Update Clerk user's public metadata to mark onboarding as complete
    console.log('🔄 Updating Clerk metadata...')
    const client = await clerkClient()
    await client.users.updateUser(userId, {
      publicMetadata: {
        onboardingComplete: true,
        name,
        year,
        major,
      },
    })
    console.log('✅ Clerk metadata updated')

    console.log('🎉 Onboarding completed successfully!')
    return { 
      success: true, 
      message: 'Onboarding completed successfully',
      data: updateResult.data 
    }
  } catch (error: any) {
    console.error('❌ Onboarding error:', error)
    return { success: false, error: 'There was an error completing onboarding' }
  }
}

export async function getOnboardingStatus(userId: string) {
  try {
    const client = await clerkClient()
    const user = await client.users.getUser(userId)
    
    return {
      success: true,
      onboardingComplete: user.publicMetadata?.onboardingComplete === true
    }
  } catch (error: any) {
    return {
      success: false,
      error: 'Error checking onboarding status'
    }
  }
}