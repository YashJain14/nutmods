import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { joinCourse, leaveCourse } from '@/lib/actions/forum.actions';

export async function POST(request: NextRequest, props: { params: Promise<{ courseCode: string }> }) {
  const params = await props.params;
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { courseCode } = params;
    const result = await joinCourse(userId, courseCode);

    if (result.success) {
      return NextResponse.json({ message: 'Successfully joined course' });
    } else {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
  } catch (error) {
    console.error('Error joining course:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, props: { params: Promise<{ courseCode: string }> }) {
  const params = await props.params;
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { courseCode } = params;
    const result = await leaveCourse(userId, courseCode);

    if (result.success) {
      return NextResponse.json({ message: 'Successfully left course' });
    } else {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
  } catch (error) {
    console.error('Error leaving course:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}