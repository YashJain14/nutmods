// src/app/api/forum/courses/[courseCode]/rate/route.ts - Updated to use new function

import { NextRequest } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { createCourseRating } from '@/lib/actions/forum.actions'; // Updated import

export async function POST(request: NextRequest, props: { params: Promise<{ courseCode: string }> }) {
  const params = await props.params;
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { courseCode } = params;
    const body = await request.json();
    
    const { difficulty, workload, overall, review, semester } = body;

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
    if (difficulty && (difficulty < 1 || difficulty > 5)) {
      return Response.json(
        { error: 'Difficulty rating must be between 1-5' },
        { status: 400 }
      );
    }

    if (workload && (workload < 1 || workload > 5)) {
      return Response.json(
        { error: 'Workload rating must be between 1-5' },
        { status: 400 }
      );
    }

    const result = await createCourseRating(clerkId, {
      courseCode: courseCode.toUpperCase(),
      difficulty,
      workload,
      overall,
      review,
      semester
    });

    if (!result.success) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    return Response.json(result.data);
  } catch (error: any) {
    console.error('Error creating course rating:', error);
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}