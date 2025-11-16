import { NextRequest, NextResponse } from 'next/server';
import { getProfessorById } from '@/lib/actions/forum.actions';

export async function GET(request: NextRequest, props: { params: Promise<{ professorId: string }> }) {
  const params = await props.params;
  try {
    const { professorId } = params;
    const result = await getProfessorById(professorId);

    if (result.success) {
      return NextResponse.json(result.data);
    } else {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }
  } catch (error) {
    console.error('Error fetching professor:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}