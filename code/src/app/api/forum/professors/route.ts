import { NextRequest, NextResponse } from 'next/server';
import { getProfessors } from '@/lib/actions/forum.actions';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const params = {
      search: searchParams.get('search') || undefined,
      school: searchParams.get('school') || undefined,
      page: parseInt(searchParams.get('page') || '1'),
      limit: parseInt(searchParams.get('limit') || '50')
    };

    const result = await getProfessors(params);

    if (result.success) {
      return NextResponse.json(result.data);
    } else {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
  } catch (error) {
    console.error('Error fetching professors:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}