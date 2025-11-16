import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { generateTimetableCombinations } from '@/lib/actions/timetable.actions';

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { courseCodes } = await request.json();

    if (!courseCodes || !Array.isArray(courseCodes)) {
      return NextResponse.json({ error: 'courseCodes array is required' }, { status: 400 });
    }

    const result = await generateTimetableCombinations(courseCodes);

    if (result.success) {
      return NextResponse.json(result.data);
    } else {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
  } catch (error) {
    console.error('Error generating timetable combinations:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
