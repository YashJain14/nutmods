import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { generateGroupTimetables } from '@/lib/actions/timetable.actions';

// POST /api/timetable/group/[groupId]/generate - Generate group timetables
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { groupId } = await params;
    console.log('Generating timetables for group:', groupId, 'by user:', userId);

    const result = await generateGroupTimetables(userId, groupId);
    console.log('Generation result:', result.success ? 'Success' : 'Failed', result.error || '');

    if (!result.success) {
      console.error('Generation failed:', result.error);
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result.data);
  } catch (error: any) {
    console.error('Generation exception:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
