'use client';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface ClassSession {
  type: string;
  group: string;
  day: string;
  time: string;
  venue: string;
  weeks: string;
}

interface TimetableCourse {
  courseCode: string;
  courseName: string;
  indexNumber: string;
  classes: ClassSession[];
}

interface MemberInfo {
  userId: string;
  username: string;
}

interface GroupTimetableGridProps {
  courses: TimetableCourse[];
  currentUserId: string;
  groupMembers: MemberInfo[];
  memberTimetables: Array<{
    userId: string;
    username: string;
    courses: Array<{ courseCode: string; indexNumber: string }>;
  }>;
  commonCourseIndexes: Record<string, string>;
}

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const TIME_SLOTS = [
  '0800-0830',
  '0830-0930',
  '0930-1030',
  '1030-1130',
  '1130-1230',
  '1230-1330',
  '1330-1430',
  '1430-1530',
  '1530-1630',
  '1630-1730',
  '1730-1830',
  '1830-1930',
  '1930-2030',
  '2030-2130',
  '2130-2230',
  '2230-2330',
];

// Parse time "0930-1120" to { start: minutes, end: minutes }
function parseTime(timeStr: string): { start: number; end: number } {
  const [startStr, endStr] = timeStr.split('-');
  const startHour = parseInt(startStr.substring(0, 2));
  const startMin = parseInt(startStr.substring(2));
  const endHour = parseInt(endStr.substring(0, 2));
  const endMin = parseInt(endStr.substring(2));

  return {
    start: startHour * 60 + startMin,
    end: endHour * 60 + endMin,
  };
}

// Check if class overlaps with time slot
function classOverlapsSlot(classTime: string, slotTime: string): boolean {
  const classTimeRange = parseTime(classTime);
  const slotTimeRange = parseTime(slotTime);

  return classTimeRange.start < slotTimeRange.end && slotTimeRange.start < classTimeRange.end;
}

// Calculate how many slots this class spans
function calculateRowSpan(classTime: string, startSlotIndex: number): number {
  const classTimeRange = parseTime(classTime);
  let span = 0;

  for (let i = startSlotIndex; i < TIME_SLOTS.length; i++) {
    const slotTimeRange = parseTime(TIME_SLOTS[i]);
    if (slotTimeRange.start >= classTimeRange.end) break;
    if (slotTimeRange.end > classTimeRange.start) span++;
  }

  return span;
}

// Format time for display
function formatTimeSlot(timeStr: string): string {
  const [start, end] = timeStr.split('-');
  return `${start.substring(0, 2)}${start.substring(2)} to\n${end.substring(0, 2)}${end.substring(2)}`;
}

// Get initials from username
function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
}

// Get color for avatar based on user ID
function getAvatarColor(userId: string): string {
  const colors = [
    'bg-red-500',
    'bg-blue-500',
    'bg-green-500',
    'bg-yellow-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-indigo-500',
    'bg-orange-500',
  ];
  const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[hash % colors.length];
}

export default function GroupTimetableGrid({
  courses,
  currentUserId,
  groupMembers,
  memberTimetables,
  commonCourseIndexes,
}: GroupTimetableGridProps) {
  // Build a map of classes by day and time slot
  const gridData: Map<string, any[]> = new Map();

  courses.forEach((course) => {
    course.classes.forEach((classSession) => {
      const key = `${classSession.day}`;
      if (!gridData.has(key)) {
        gridData.set(key, []);
      }

      // Find which members are taking this course with this index
      const membersInClass = memberTimetables
        .filter((mt) =>
          mt.courses.some(
            (c) => c.courseCode === course.courseCode && c.indexNumber === course.indexNumber
          )
        )
        .map((mt) => ({
          userId: mt.userId,
          username: mt.username,
        }));

      const isCommonCourse = commonCourseIndexes[course.courseCode] === course.indexNumber;

      gridData.get(key)!.push({
        ...classSession,
        courseCode: course.courseCode,
        courseName: course.courseName,
        indexNumber: course.indexNumber,
        membersInClass,
        isCommonCourse,
      });
    });
  });

  // Track which cells have been rendered as part of rowspan
  const renderedCells = new Set<string>();

  return (
    <TooltipProvider>
      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-muted">
              <th className="border p-2 font-semibold min-w-[100px]">TIME\\DAY</th>
              {DAYS.map((day) => (
                <th key={day} className="border p-2 font-semibold min-w-[180px]">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TIME_SLOTS.map((timeSlot, slotIndex) => (
              <tr key={timeSlot}>
                <td className="border p-2 bg-muted/50 font-medium whitespace-pre-wrap text-center">
                  {formatTimeSlot(timeSlot)}
                </td>
                {DAYS.map((day) => {
                  const cellKey = `${day}-${slotIndex}`;

                  // Skip if already rendered as part of a rowspan
                  if (renderedCells.has(cellKey)) {
                    return null;
                  }

                  // Find classes that overlap with this slot
                  const classes =
                    gridData.get(day)?.filter((cls) => classOverlapsSlot(cls.time, timeSlot)) ||
                    [];

                  if (classes.length === 0) {
                    return <td key={day} className="border p-2 bg-background"></td>;
                  }

                  // Take the first class that starts in or before this slot
                  const classSession = classes[0];
                  const rowSpan = calculateRowSpan(classSession.time, slotIndex);

                  // Mark cells as rendered
                  for (let i = 0; i < rowSpan; i++) {
                    renderedCells.add(`${day}-${slotIndex + i}`);
                  }

                  return (
                    <td
                      key={day}
                      rowSpan={rowSpan}
                      className={`border p-2 align-top ${
                        classSession.isCommonCourse
                          ? 'bg-blue-50 dark:bg-blue-950/30'
                          : 'bg-primary/5'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="font-semibold text-primary">
                          {classSession.courseCode} {classSession.type} {classSession.group}
                        </div>
                        <div className="text-muted-foreground">{classSession.venue}</div>
                        <div className="text-[10px]">{classSession.time.replace('-', ' to ')}</div>
                        <div className="text-[10px] text-muted-foreground">{classSession.weeks}</div>

                        {/* Show member avatars */}
                        {classSession.membersInClass.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-2 border-t">
                            {classSession.membersInClass.map((member: MemberInfo) => (
                              <Tooltip key={member.userId}>
                                <TooltipTrigger asChild>
                                  <Avatar
                                    className={`h-6 w-6 text-[10px] cursor-help ${
                                      member.userId === currentUserId
                                        ? 'ring-2 ring-primary'
                                        : ''
                                    }`}
                                  >
                                    <AvatarFallback
                                      className={`${getAvatarColor(member.userId)} text-white`}
                                    >
                                      {getInitials(member.username)}
                                    </AvatarFallback>
                                  </Avatar>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="text-xs">
                                    {member.username}
                                    {member.userId === currentUserId && ' (You)'}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            ))}
                          </div>
                        )}

                        {classSession.isCommonCourse && (
                          <div className="text-[10px] font-medium text-blue-600 dark:text-blue-400 pt-1">
                            ✓ Common class
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </TooltipProvider>
  );
}
