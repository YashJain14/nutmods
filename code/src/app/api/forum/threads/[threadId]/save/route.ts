import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { saveThread, unsaveThread } from '@/lib/actions/forum.actions';

export async function POST(request: NextRequest, props: { params: Promise<{ threadId: string }> }) {
  const params = await props.params;
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { threadId } = params;
    const result = await saveThread(userId, threadId);

    if (result.success) {
      return NextResponse.json({ message: 'Thread saved successfully' });
    } else {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
  } catch (error) {
    console.error('Error saving thread:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, props: { params: Promise<{ threadId: string }> }) {
  const params = await props.params;
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { threadId } = params;
    const result = await unsaveThread(userId, threadId);

    if (result.success) {
      return NextResponse.json({ message: 'Thread unsaved successfully' });
    } else {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
  } catch (error) {
    console.error('Error unsaving thread:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}