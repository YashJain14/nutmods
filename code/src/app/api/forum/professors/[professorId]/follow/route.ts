import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { followProfessor, unfollowProfessor } from '@/lib/actions/forum.actions';

export async function POST(request: NextRequest, props: { params: Promise<{ professorId: string }> }) {
  const params = await props.params;
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { professorId } = params;
    const result = await followProfessor(userId, professorId);

    if (result.success) {
      return NextResponse.json({ message: 'Successfully followed professor' });
    } else {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
  } catch (error) {
    console.error('Error following professor:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, props: { params: Promise<{ professorId: string }> }) {
  const params = await props.params;
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { professorId } = params;
    const result = await unfollowProfessor(userId, professorId);

    if (result.success) {
      return NextResponse.json({ message: 'Successfully unfollowed professor' });
    } else {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
  } catch (error) {
    console.error('Error unfollowing professor:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}