import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/actions/user.actions'

// GET /api/user/me - Get current user's data (including MongoDB _id)
export async function GET() {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const result = await getCurrentUser(userId)

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 404 })
    }

    return NextResponse.json(result.data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
