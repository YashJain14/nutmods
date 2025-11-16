import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { createTimetableGroup, getUserTimetableGroups } from '@/lib/actions/timetable.actions';

// POST /api/timetable/group - Create a new group
export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { name, description, semester, isPrivate, courseCodes } = body;

    if (!name || !semester) {
      return NextResponse.json(
        { error: 'Name and semester are required' },
        { status: 400 }
      );
    }

    const result = await createTimetableGroup(userId, {
      name,
      description,
      semester,
      isPrivate: isPrivate || false,
      courseCodes: courseCodes || []
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result.data, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/timetable/group - Get user's groups
export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const result = await getUserTimetableGroups(userId);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result.data);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
