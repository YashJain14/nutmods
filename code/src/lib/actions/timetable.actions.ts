import connectDB from '@/lib/database';
import { Timetable, TimetableGroup, User, Course } from '@/models';
import mongoose from 'mongoose';

// INDIVIDUAL TIMETABLE ACTIONS
export async function createTimetable(clerkId: string, data: {
  name: string;
  semester: string;
  courses: { courseCode: string; indexNumber: string; }[];
}) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    // Deactivate other timetables
    await Timetable.updateMany(
      { ownerId: user._id, type: 'individual' },
      { isActive: false }
    );

    const timetable = await Timetable.create({
      ...data,
      type: 'individual',
      ownerId: user._id,
      isActive: true,
    });

    return { success: true, data: timetable };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getUserTimetables(clerkId: string, semester?: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    let query: any = { ownerId: user._id, type: 'individual' };
    if (semester) query.semester = semester;

    const timetables = await Timetable.find(query)
      .sort({ isActive: -1, createdAt: -1 })
      .lean();

    return { success: true, data: timetables };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getTimetableById(clerkId: string, timetableId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const timetable = await Timetable.findOne({
      _id: timetableId,
      ownerId: user._id
    }).lean();

    if (!timetable) throw new Error('Timetable not found');

    return { success: true, data: JSON.parse(JSON.stringify(timetable)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getTimetableWithDetails(clerkId: string, timetableId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const timetable: any = await Timetable.findOne({
      _id: timetableId,
      ownerId: user._id
    }).lean();

    if (!timetable) throw new Error('Timetable not found');

    // Fetch full course details with class schedules
    const courseDetails = await Promise.all(
      (timetable.courses || []).map(async (tc: any) => {
        const course: any = await Course.findOne({ code: tc.courseCode }).lean();
        if (!course || !course.indexes) return null;

        const index = course.indexes.find((idx: any) => idx.indexNumber === tc.indexNumber);
        if (!index) return null;

        return {
          courseCode: course.code,
          courseName: course.name,
          indexNumber: index.indexNumber,
          classes: index.classes,
        };
      })
    );

    const validCourses = courseDetails.filter((c: any) => c !== null);

    return {
      success: true,
      data: {
        timetable: JSON.parse(JSON.stringify(timetable)),
        courses: validCourses,
      },
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateTimetable(clerkId: string, timetableId: string, updates: {
  name?: string;
  courses?: { courseCode: string; indexNumber: string; }[];
}) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const timetable = await Timetable.findOneAndUpdate(
      { _id: timetableId, ownerId: user._id },
      { ...updates, updatedAt: new Date() },
      { new: true }
    );

    if (!timetable) throw new Error('Timetable not found');

    return { success: true, data: timetable };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteTimetable(clerkId: string, timetableId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const timetable = await Timetable.findOneAndDelete({
      _id: timetableId,
      ownerId: user._id
    });

    if (!timetable) throw new Error('Timetable not found');

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function setActiveTimetable(clerkId: string, timetableId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    // Deactivate all timetables
    await Timetable.updateMany(
      { ownerId: user._id, type: 'individual' },
      { isActive: false }
    );

    // Activate selected timetable
    const timetable = await Timetable.findOneAndUpdate(
      { _id: timetableId, ownerId: user._id },
      { isActive: true },
      { new: true }
    );

    if (!timetable) throw new Error('Timetable not found');

    return { success: true, data: timetable };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// Helper: Generate unique invite code
function generateInviteCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// TIMETABLE GROUP ACTIONS
export async function createTimetableGroup(clerkId: string, data: {
  name: string;
  description?: string;
  semester: string;
  isPrivate?: boolean;
  courseCodes: string[]; // Creator's courses
}) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    // Generate unique invite code
    let inviteCode = generateInviteCode();
    let existingGroup = await TimetableGroup.findOne({ inviteCode });

    // Regenerate if collision (very unlikely)
    while (existingGroup) {
      inviteCode = generateInviteCode();
      existingGroup = await TimetableGroup.findOne({ inviteCode });
    }

    const group = await TimetableGroup.create({
      ...data,
      inviteCode,
      creatorId: user._id,
      creatorClerkId: user.clerkId,
      members: [{
        userId: user._id,
        clerkId: user.clerkId,
        username: user.name,
        courseCodes: data.courseCodes || [],
        joinedAt: new Date()
      }]
    });

    // Add group to user's timetableGroups
    await User.findByIdAndUpdate(user._id, {
      $addToSet: { timetableGroups: group._id }
    });

    return { success: true, data: JSON.parse(JSON.stringify(group)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getUserTimetableGroups(clerkId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const groups = await TimetableGroup.find({
      'members.userId': user._id
    }).sort({ createdAt: -1 }).lean();

    return { success: true, data: groups };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getTimetableGroupById(clerkId: string, groupId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const group = await TimetableGroup.findOne({
      _id: groupId,
      'members.userId': user._id
    });

    if (!group) throw new Error('Group not found or access denied');

    return { success: true, data: group };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateTimetableGroup(clerkId: string, groupId: string, updates: {
  name?: string;
  description?: string;
  isPrivate?: boolean;
}) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const group = await TimetableGroup.findOneAndUpdate(
      { _id: groupId, creatorId: user._id },
      { ...updates, updatedAt: new Date() },
      { new: true }
    );

    if (!group) throw new Error('Group not found or not authorized');

    return { success: true, data: group };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteTimetableGroup(clerkId: string, groupId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const group = await TimetableGroup.findOneAndDelete({
      _id: groupId,
      creatorId: user._id
    });

    if (!group) throw new Error('Group not found or not authorized');

    // Remove group from all members' timetableGroups
    await User.updateMany(
      { 'timetableGroups': groupId },
      { $pull: { timetableGroups: groupId } }
    );

    // Delete all group timetables
    await Timetable.deleteMany({ ownerId: groupId, type: 'group' });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function joinTimetableGroupByInvite(clerkId: string, inviteCode: string, courseCodes: string[]) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const group = await TimetableGroup.findOne({ inviteCode });
    if (!group) throw new Error('Invalid invite code');

    // Check if user is already a member
    const isMember = group.members.some((member: any) =>
      member.userId.toString() === user._id.toString()
    );

    if (isMember) throw new Error('Already a member of this group');

    // Add user to group with their courses
    await TimetableGroup.findByIdAndUpdate(group._id, {
      $addToSet: {
        members: {
          userId: user._id,
          clerkId: user.clerkId,
          username: user.name,
          courseCodes: courseCodes || [],
          joinedAt: new Date()
        }
      }
    });

    // Add group to user's timetableGroups
    await User.findByIdAndUpdate(user._id, {
      $addToSet: { timetableGroups: group._id }
    });

    return { success: true, data: JSON.parse(JSON.stringify(group)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// Keep old function for backward compatibility
export async function joinTimetableGroup(clerkId: string, groupId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const group = await TimetableGroup.findById(groupId);
    if (!group) throw new Error('Group not found');

    // Check if user is already a member
    const isMember = group.members.some((member: any) =>
      member.userId.toString() === user._id.toString()
    );

    if (isMember) throw new Error('Already a member of this group');

    // Add user to group
    await TimetableGroup.findByIdAndUpdate(groupId, {
      $addToSet: {
        members: {
          userId: user._id,
          clerkId: user.clerkId,
          username: user.name,
          courseCodes: [],
          joinedAt: new Date()
        }
      }
    });

    // Add group to user's timetableGroups
    await User.findByIdAndUpdate(user._id, {
      $addToSet: { timetableGroups: groupId }
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function leaveTimetableGroup(clerkId: string, groupId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const group = await TimetableGroup.findById(groupId);
    if (!group) throw new Error('Group not found');

    // Don't allow creator to leave
    if (group.creatorId.toString() === user._id.toString()) {
      throw new Error('Group creator cannot leave. Delete the group instead.');
    }

    // Remove user from group
    await TimetableGroup.findByIdAndUpdate(groupId, {
      $pull: { members: { userId: user._id } }
    });

    // Remove group from user's timetableGroups
    await User.findByIdAndUpdate(user._id, {
      $pull: { timetableGroups: groupId }
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function removeMemberFromGroup(clerkId: string, groupId: string, memberUserId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const group = await TimetableGroup.findById(groupId);
    if (!group) throw new Error('Group not found');

    // Only creator can remove members
    if (group.creatorId.toString() !== user._id.toString()) {
      throw new Error('Only the group creator can remove members');
    }

    // Cannot remove creator
    if (group.creatorId.toString() === memberUserId) {
      throw new Error('Cannot remove the group creator');
    }

    // Remove member from group
    await TimetableGroup.findByIdAndUpdate(groupId, {
      $pull: { members: { userId: new mongoose.Types.ObjectId(memberUserId) } }
    });

    // Remove group from member's timetableGroups
    await User.findByIdAndUpdate(memberUserId, {
      $pull: { timetableGroups: groupId }
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateMemberCourses(clerkId: string, groupId: string, courseCodes: string[]) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const group = await TimetableGroup.findOne({
      _id: groupId,
      'members.userId': user._id
    });

    if (!group) throw new Error('Group not found or access denied');

    // Update member's courses
    await TimetableGroup.updateOne(
      { _id: groupId, 'members.userId': user._id },
      { $set: { 'members.$.courseCodes': courseCodes } }
    );

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getGroupByInviteCode(inviteCode: string) {
  try {
    await connectDB();

    const group = await TimetableGroup.findOne({ inviteCode }).lean();
    if (!group) throw new Error('Invalid invite code');

    return { success: true, data: JSON.parse(JSON.stringify(group)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// GROUP TIMETABLE ACTIONS
export async function createGroupTimetable(clerkId: string, groupId: string, data: {
  name: string;
  courses: { courseCode: string; indexNumber: string; }[];
}) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    // Verify user is a member of the group
    const group = await TimetableGroup.findOne({
      _id: groupId,
      'members.userId': user._id
    });

    if (!group) throw new Error('Group not found or access denied');

    const timetable = await Timetable.create({
      ...data,
      semester: group.semester,
      type: 'group',
      ownerId: groupId,
    });

    return { success: true, data: timetable };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getGroupTimetables(clerkId: string, groupId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    // Verify user is a member of the group
    const group = await TimetableGroup.findOne({
      _id: groupId,
      'members.userId': user._id
    });

    if (!group) throw new Error('Group not found or access denied');

    const timetables = await Timetable.find({
      ownerId: groupId,
      type: 'group'
    }).sort({ createdAt: -1 }).lean();

    return { success: true, data: timetables };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function generateGroupTimetables(clerkId: string, groupId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    // Get group with all members
    const group: any = await TimetableGroup.findOne({
      _id: groupId,
      'members.userId': user._id
    }).lean();

    if (!group) throw new Error('Group not found or access denied');

    // Get all unique courses from all members
    const allCourseCodes = new Set<string>();
    group.members.forEach((member: any) => {
      member.courseCodes?.forEach((code: string) => allCourseCodes.add(code));
    });

    if (allCourseCodes.size === 0) {
      const membersWithoutCourses = group.members.filter((m: any) => !m.courseCodes || m.courseCodes.length === 0);
      return {
        success: false,
        error: `No courses added by group members. ${membersWithoutCourses.length} member(s) need to add courses.`
      };
    }

    // Fetch course data with indexes
    const courseData: any[] = [];
    for (const code of allCourseCodes) {
      const course: any = await Course.findOne({ code }).lean();
      if (!course) {
        return { success: false, error: `Course ${code} not found in database` };
      }
      if (!course.indexes || course.indexes.length === 0) {
        return { success: false, error: `Course ${code} has no available indexes` };
      }
      courseData.push(course);
    }

    // Build map: courseCode -> list of members taking it
    const courseToMembers = new Map<string, string[]>();
    group.members.forEach((member: any) => {
      member.courseCodes?.forEach((code: string) => {
        if (!courseToMembers.has(code)) {
          courseToMembers.set(code, []);
        }
        courseToMembers.get(code)!.push(member.userId.toString());
      });
    });

    // Identify common courses (taken by 2+ members)
    const commonCourses = new Set<string>();
    courseToMembers.forEach((members, code) => {
      if (members.length > 1) {
        commonCourses.add(code);
      }
    });

    // Generate assignments: try to assign same index for common courses
    // This is a constraint satisfaction problem
    const memberTimetables = new Map<string, any[]>();
    group.members.forEach((member: any) => {
      memberTimetables.set(member.userId.toString(), []);
    });

    // Track assigned indexes for common courses
    const commonCourseIndexes = new Map<string, string>();

    // Process courses: common courses first, then unique courses
    const coursesToProcess = Array.from(allCourseCodes);
    const commonCoursesFirst = coursesToProcess.sort((a, b) => {
      const aCommon = commonCourses.has(a) ? 0 : 1;
      const bCommon = commonCourses.has(b) ? 0 : 1;
      return aCommon - bCommon;
    });

    for (const courseCode of commonCoursesFirst) {
      const course = courseData.find(c => c.code === courseCode);
      const membersTaking = courseToMembers.get(courseCode) || [];
      const isCommon = commonCourses.has(courseCode);

      if (isCommon) {
        // For common courses, find an index that works for ALL members taking it
        let foundValidIndex = false;

        for (const index of course.indexes) {
          let validForAll = true;

          // Check if this index conflicts with any member's current schedule
          for (const memberId of membersTaking) {
            const memberSchedule = memberTimetables.get(memberId) || [];

            for (const assigned of memberSchedule) {
              const assignedCourse = courseData.find(c => c.code === assigned.courseCode);
              const assignedIndex = assignedCourse.indexes.find((idx: any) => idx.indexNumber === assigned.indexNumber);

              if (indexesConflict(index, assignedIndex)) {
                validForAll = false;
                break;
              }
            }

            if (!validForAll) break;
          }

          if (validForAll) {
            // Assign this index to all members taking this course
            for (const memberId of membersTaking) {
              memberTimetables.get(memberId)!.push({
                courseCode: course.code,
                indexNumber: index.indexNumber
              });
            }
            commonCourseIndexes.set(courseCode, index.indexNumber);
            foundValidIndex = true;
            break;
          }
        }

        if (!foundValidIndex) {
          // No valid index found for this common course
          return {
            success: false,
            error: `Cannot find a common index for course ${courseCode} that works for all ${membersTaking.length} members taking it. Try adjusting other courses.`
          };
        }
      } else {
        // For unique courses, just find any valid index for that member
        const memberId = membersTaking[0];
        const memberSchedule = memberTimetables.get(memberId) || [];

        let foundValidIndex = false;
        for (const index of course.indexes) {
          let hasConflict = false;

          for (const assigned of memberSchedule) {
            const assignedCourse = courseData.find(c => c.code === assigned.courseCode);
            const assignedIndex = assignedCourse.indexes.find((idx: any) => idx.indexNumber === assigned.indexNumber);

            if (indexesConflict(index, assignedIndex)) {
              hasConflict = true;
              break;
            }
          }

          if (!hasConflict) {
            memberSchedule.push({
              courseCode: course.code,
              indexNumber: index.indexNumber
            });
            foundValidIndex = true;
            break;
          }
        }

        if (!foundValidIndex) {
          return {
            success: false,
            error: `Cannot find a valid index for course ${courseCode} for member ${memberId}`
          };
        }
      }
    }

    // Build result with member details and full course information
    const result: any[] = [];
    for (const member of group.members) {
      const memberSchedule = memberTimetables.get(member.userId.toString()) || [];

      // Enrich each course with full details
      const enrichedCourses = await Promise.all(
        memberSchedule.map(async (item: any) => {
          const course = courseData.find(c => c.code === item.courseCode);
          const index = course.indexes.find((idx: any) => idx.indexNumber === item.indexNumber);

          return {
            courseCode: course.code,
            courseName: course.name,
            indexNumber: item.indexNumber,
            classes: index.classes
          };
        })
      );

      result.push({
        userId: member.clerkId, // Use clerkId for frontend matching
        username: member.username,
        courses: enrichedCourses
      });
    }

    return {
      success: true,
      data: {
        memberTimetables: result,
        commonCourses: Array.from(commonCourses),
        commonCourseIndexes: Object.fromEntries(commonCourseIndexes)
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// TIMETABLE GENERATION UTILITIES

// Helper: Parse time string "0930-1120" to minutes from midnight
function parseTime(timeStr: string): { start: number; end: number } {
  const [startStr, endStr] = timeStr.split('-');
  const startHour = parseInt(startStr.substring(0, 2));
  const startMin = parseInt(startStr.substring(2));
  const endHour = parseInt(endStr.substring(0, 2));
  const endMin = parseInt(endStr.substring(2));

  return {
    start: startHour * 60 + startMin,
    end: endHour * 60 + endMin
  };
}

// Helper: Check if two time slots overlap
function timeSlotsOverlap(time1: string, time2: string): boolean {
  const slot1 = parseTime(time1);
  const slot2 = parseTime(time2);

  // Two slots overlap if one starts before the other ends
  return (slot1.start < slot2.end && slot2.start < slot1.end);
}

// Helper: Check if two indexes have conflicting classes
function indexesConflict(index1: any, index2: any): boolean {
  for (const class1 of index1.classes) {
    for (const class2 of index2.classes) {
      if (class1.day === class2.day && timeSlotsOverlap(class1.time, class2.time)) {
        return true;
      }
    }
  }
  return false;
}

// Analyze conflicts between courses
function analyzeConflicts(courseData: any[]) {
  const conflicts: any[] = [];

  // Check conflicts between each pair of courses
  for (let i = 0; i < courseData.length; i++) {
    for (let j = i + 1; j < courseData.length; j++) {
      const course1 = courseData[i];
      const course2 = courseData[j];

      // Check if ALL indexes of course1 conflict with ALL indexes of course2
      let allConflict = true;
      let conflictDetails: any[] = [];

      for (const idx1 of course1.indexes) {
        for (const idx2 of course2.indexes) {
          const hasConflict = indexesConflict(idx1, idx2);

          if (hasConflict) {
            // Find specific conflicting classes
            for (const class1 of idx1.classes) {
              for (const class2 of idx2.classes) {
                if (class1.day === class2.day && timeSlotsOverlap(class1.time, class2.time)) {
                  conflictDetails.push({
                    course1Index: idx1.indexNumber,
                    course2Index: idx2.indexNumber,
                    day: class1.day,
                    time1: class1.time,
                    time2: class2.time,
                    type1: class1.type,
                    type2: class2.type
                  });
                }
              }
            }
          } else {
            allConflict = false;
          }
        }
      }

      if (allConflict && conflictDetails.length > 0) {
        conflicts.push({
          course1: course1.code,
          course2: course2.code,
          severity: 'complete', // All indexes conflict
          details: conflictDetails.slice(0, 3) // Show first 3 conflicts
        });
      }
    }
  }

  return conflicts;
}

// Generate all possible non-conflicting timetable combinations
export async function generateTimetableCombinations(courseCodes: string[]) {
  try {
    await connectDB();

    // Remove duplicates and empty strings
    const uniqueCourseCodes = Array.from(new Set(courseCodes.filter(code => code && code.trim())));

    if (uniqueCourseCodes.length === 0) {
      return { success: false, error: 'No valid course codes provided' };
    }

    // Fetch all courses
    const courses = await Course.find({
      code: { $in: uniqueCourseCodes }
    }).lean();

    // Validate all courses exist
    const foundCodes = courses.map((c: any) => c.code);
    const missingCodes = uniqueCourseCodes.filter(code => !foundCodes.includes(code));

    if (missingCodes.length > 0) {
      return {
        success: false,
        error: `Courses not found: ${missingCodes.join(', ')}`
      };
    }

    // Check if any course has no indexes
    const coursesWithoutIndexes = courses.filter((c: any) => !c.indexes || c.indexes.length === 0);
    if (coursesWithoutIndexes.length > 0) {
      return {
        success: false,
        error: `Courses have no available indexes: ${coursesWithoutIndexes.map((c: any) => c.code).join(', ')}`
      };
    }

    // Prepare course data with indexes
    const courseData = courses.map((course: any) => ({
      code: course.code,
      name: course.name,
      indexes: course.indexes.map((idx: any) => ({
        indexNumber: idx.indexNumber,
        classes: idx.classes
      }))
    }));

    // Generate all combinations using backtracking
    const validCombinations: any[] = [];
    const maxCombinations = 1000; // Limit to prevent explosion

    function backtrack(courseIndex: number, currentSelection: any[]) {
      // Stop if we've found enough combinations
      if (validCombinations.length >= maxCombinations) return;

      // Base case: selected an index for all courses
      if (courseIndex === courseData.length) {
        validCombinations.push([...currentSelection]);
        return;
      }

      const course = courseData[courseIndex];

      // Try each index for this course
      for (const index of course.indexes) {
        // Check if this index conflicts with any already selected
        let hasConflict = false;
        for (const selected of currentSelection) {
          if (indexesConflict(index, selected.index)) {
            hasConflict = true;
            break;
          }
        }

        if (!hasConflict) {
          currentSelection.push({
            courseCode: course.code,
            courseName: course.name,
            indexNumber: index.indexNumber,
            index: index
          });

          backtrack(courseIndex + 1, currentSelection);

          currentSelection.pop();
        }
      }
    }

    backtrack(0, []);

    if (validCombinations.length === 0) {
      // Analyze conflicts to provide helpful error message
      const conflicts = analyzeConflicts(courseData);

      if (conflicts.length > 0) {
        const completeConflicts = conflicts.filter(c => c.severity === 'complete');

        if (completeConflicts.length > 0) {
          // Build detailed error message
          let errorMsg = '❌ **Time Conflicts Detected**\n\n';
          errorMsg += 'The following courses have conflicting schedules:\n\n';

          completeConflicts.forEach(conflict => {
            const detail = conflict.details[0];
            errorMsg += `• **${conflict.course1}** vs **${conflict.course2}**\n`;
            errorMsg += `  Conflict on ${detail.day}: ${detail.time1} (${detail.type1}) overlaps with ${detail.time2} (${detail.type2})\n\n`;
          });

          errorMsg += '**Suggestions to resolve:**\n';

          // Find course that conflicts with the most others
          const conflictCount: Record<string, Set<string>> = {};
          completeConflicts.forEach(c => {
            if (!conflictCount[c.course1]) conflictCount[c.course1] = new Set();
            if (!conflictCount[c.course2]) conflictCount[c.course2] = new Set();
            conflictCount[c.course1].add(c.course2);
            conflictCount[c.course2].add(c.course1);
          });

          const sortedCourses = Object.entries(conflictCount)
            .sort((a, b) => b[1].size - a[1].size);

          if (sortedCourses.length > 0) {
            const [problematicCourse, conflictingWith] = sortedCourses[0];
            errorMsg += `• Try removing **${problematicCourse}** (conflicts with ${conflictingWith.size} course${conflictingWith.size > 1 ? 's' : ''})\n`;

            if (sortedCourses.length > 1) {
              errorMsg += `• Or try removing **${sortedCourses[1][0]}**\n`;
            }
          }

          return {
            success: false,
            error: errorMsg,
            conflicts: completeConflicts
          };
        }
      }

      return {
        success: false,
        error: 'No valid timetable combinations found. All possible combinations have time conflicts.'
      };
    }

    // Format results
    const formattedCombinations = validCombinations.map((combo, idx) => ({
      id: idx,
      courses: combo.map((item: any) => ({
        courseCode: item.courseCode,
        courseName: item.courseName,
        indexNumber: item.indexNumber,
        classes: item.index.classes
      }))
    }));

    return {
      success: true,
      data: {
        totalCombinations: formattedCombinations.length,
        combinations: formattedCombinations,
        maxReached: validCombinations.length >= maxCombinations
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function validateCourseIndexes(courses: { courseCode: string; indexNumber: string; }[]) {
  try {
    await connectDB();

    const validationResults = [];

    for (const { courseCode, indexNumber } of courses) {
      const course = await Course.findOne({ code: courseCode });

      if (!course) {
        validationResults.push({
          courseCode,
          indexNumber,
          valid: false,
          error: 'Course not found'
        });
        continue;
      }

      const indexExists = course.indexes.some((idx: any) => idx.indexNumber === indexNumber);

      if (!indexExists) {
        validationResults.push({
          courseCode,
          indexNumber,
          valid: false,
          error: 'Index not found for this course'
        });
        continue;
      }

      validationResults.push({
        courseCode,
        indexNumber,
        valid: true,
        courseData: course
      });
    }

    return { success: true, data: validationResults };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function checkTimetableConflicts(courses: { courseCode: string; indexNumber: string; }[]) {
  try {
    await connectDB();
    
    const conflicts = [];
    const schedule: { [key: string]: any[] } = {};
    
    for (const { courseCode, indexNumber } of courses) {
      const course = await Course.findOne({ code: courseCode });
      if (!course) continue;

      const index = course.indexes.find((idx: any) => idx.indexNumber === indexNumber);
      if (!index) continue;

      for (const classSession of index.classes) {
        const key = `${classSession.day}-${classSession.time}`;
        
        if (schedule[key]) {
          conflicts.push({
            time: classSession.time,
            day: classSession.day,
            courses: [
              ...schedule[key],
              { courseCode, indexNumber, type: classSession.type }
            ]
          });
        } else {
          schedule[key] = [{ courseCode, indexNumber, type: classSession.type }];
        }
      }
    }

    return { 
      success: true, 
      data: { 
        hasConflicts: conflicts.length > 0, 
        conflicts 
      } 
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// SEARCH TIMETABLE GROUPS
export async function searchTimetableGroups(params: {
  search?: string;
  semester?: string;
  page?: number;
  limit?: number;
}) {
  try {
    await connectDB();
    
    const { search, semester, page = 1, limit = 20 } = params;
    
    let query: any = { isPrivate: false };
    if (semester) query.semester = semester;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const groups = await TimetableGroup.find(query)
      .select('name description semester members.length createdAt')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const total = await TimetableGroup.countDocuments(query);

    return { 
      success: true, 
      data: { 
        groups, 
        pagination: { page, limit, total, pages: Math.ceil(total / limit) }
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}