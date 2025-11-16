import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import {
  getTimetableGroupById,
  updateTimetableGroup,
  deleteTimetableGroup,
  updateMemberCourses,
  removeMemberFromGroup
} from '@/lib/actions/timetable.actions';

// GET /api/timetable/group/[groupId] - Get group details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { groupId } = await params;
    const result = await getTimetableGroupById(userId, groupId);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }

    return NextResponse.json(result.data);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// PATCH /api/timetable/group/[groupId] - Update group or member courses
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { groupId } = await params;
    const body = await req.json();
    const { action, ...updates } = body;

    if (action === 'updateCourses') {
      // Update current user's courses
      const result = await updateMemberCourses(userId, groupId, updates.courseCodes || []);

      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }

      return NextResponse.json({ success: true });
    } else if (action === 'removeMember') {
      // Remove a member (creator only)
      const result = await removeMemberFromGroup(userId, groupId, updates.memberUserId);

      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 403 });
      }

      return NextResponse.json({ success: true });
    } else {
      // Update group settings (creator only)
      const result = await updateTimetableGroup(userId, groupId, updates);

      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 403 });
      }

      return NextResponse.json(result.data);
    }
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/timetable/group/[groupId] - Delete group
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { groupId } = await params;
    const result = await deleteTimetableGroup(userId, groupId);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 403 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
