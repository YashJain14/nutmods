// src/app/api/forum/professors/[professorId]/rate/route.ts

import { NextRequest } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { createProfessorRating } from '@/lib/actions/forum.actions'; // New function

export async function POST(request: NextRequest, props: { params: Promise<{ professorId: string }> }) {
  const params = await props.params;
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { professorId } = params;
    const body = await request.json();
    
    const { teaching, helpfulness, overall, review, semester } = body;

    // Validate required fields
    if (!overall || overall < 1 || overall > 5) {
      return Response.json(
        { error: 'Overall rating is required and must be between 1-5' },
        { status: 400 }
      );
    }

    if (!semester) {
      return Response.json(
        { error: 'Semester is required' },
        { status: 400 }
      );
    }

    // Validate optional fields
    if (teaching && (teaching < 1 || teaching > 5)) {
      return Response.json(
        { error: 'Teaching rating must be between 1-5' },
        { status: 400 }
      );
    }

    if (helpfulness && (helpfulness < 1 || helpfulness > 5)) {
      return Response.json(
        { error: 'Helpfulness rating must be between 1-5' },
        { status: 400 }
      );
    }

    // Create professor rating (no course required)
    const result = await createProfessorRating(clerkId, {
      professorId,
      teaching,
      helpfulness,
      overall,
      review,
      semester
    });

    if (!result.success) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    return Response.json(result.data);
  } catch (error: any) {
    console.error('Error creating professor rating:', error);
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}