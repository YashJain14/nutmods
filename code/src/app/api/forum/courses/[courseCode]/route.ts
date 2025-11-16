import { NextRequest, NextResponse } from 'next/server';
import { getCourseByCode } from '@/lib/actions/forum.actions';

export async function GET(request: NextRequest, props: { params: Promise<{ courseCode: string }> }) {
  const params = await props.params;
  try {
    const { courseCode } = params;
    const result = await getCourseByCode(courseCode);

    if (result.success) {
      return NextResponse.json(result.data);
    } else {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }
  } catch (error) {
    console.error('Error fetching course:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}