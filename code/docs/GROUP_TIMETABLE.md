# Group Timetable Feature Documentation

## Overview

The Group Timetable feature allows students to collaborate on timetable planning. Members add their courses, and the system automatically generates optimized timetables that schedule **common courses at the same time** for all members taking them.

**Version**: v1.1 (Production Ready)
**Status**: ✅ All known issues resolved
**Next.js**: 15.x compatible

---

## Quick Reference

**Key Files**:
- Models: [`src/models/timetableGroup.models.ts`](../src/models/timetableGroup.models.ts)
- Actions: [`src/lib/actions/timetable.actions.ts`](../src/lib/actions/timetable.actions.ts) (lines 201-808)
- API Routes: [`src/app/api/timetable/group/`](../src/app/api/timetable/group/)
- Components: [`src/components/timetable/GroupTimetableGrid.tsx`](../src/components/timetable/GroupTimetableGrid.tsx)
- Pages: [`src/app/timetable/group/`](../src/app/timetable/group/)

**Important Concepts**:
- Groups store both MongoDB `userId` and Clerk `clerkId` for members
- Frontend uses `clerkId` for all comparisons and matching
- Backend uses `userId` (ObjectId) for database operations
- Common courses automatically get same index for all members
- Unique courses get any valid non-conflicting index

**Common Issues**:
- [Courses not showing](#issue-courses-not-showing-in-your-courses) → Delete old group, create new one
- [Timetable not appearing](#issue-timetable-not-appearing-after-generation) → Check console logs
- [Build errors](#issue-build-error-usesearchparams-should-be-wrapped-in-suspense) → Already fixed

---

## Key Features

### ✅ Implemented Features

1. **Group Creation with Invite Links**
   - Creator adds group name, description, semester, and their courses
   - System generates a unique 8-character invite code
   - Shareable invite link for easy joining

2. **Course-Based Joining**
   - Members join via invite code
   - Add their course list during joining
   - Update courses later if needed

3. **Smart Timetable Generation**
   - Identifies common courses (taken by 2+ members)
   - Assigns **same index** for common courses across all members
   - Assigns non-conflicting indexes for unique courses
   - Returns individual timetables for each member

4. **Visual Timetable Display**
   - Weekly grid view with user avatars
   - Common classes highlighted in blue
   - Hover over avatars to see who shares each class
   - Current user highlighted with ring border

5. **Member Management**
   - Group creator can remove members
   - Members can leave (except creator)
   - Creator can delete entire group
   - View all member courses

6. **Conflict Resolution**
   - Detailed error messages when no solution exists
   - Shows which courses conflict
   - Suggests which courses to remove
   - Regenerate after changes

---

## Architecture

### Database Model Changes

**File**: [src/models/timetableGroup.models.ts](../src/models/timetableGroup.models.ts)

```typescript
interface ITimetableGroup {
  name: string;
  description?: string;
  creatorId: ObjectId;              // MongoDB ObjectId
  creatorClerkId: string;           // Clerk ID for frontend comparison
  inviteCode: string;               // 8-char unique code
  members: IGroupMember[];
  semester: string;
  isPrivate: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface IGroupMember {
  userId: ObjectId;                 // MongoDB ObjectId (for backend operations)
  clerkId: string;                  // Clerk ID (for frontend matching)
  username: string;
  courseCodes: string[];            // Member's courses
  joinedAt: Date;
}
```

**Key Design Decision**:
- Store both MongoDB `userId` and Clerk `clerkId` for each member
- MongoDB IDs used for database operations (joins, queries)
- Clerk IDs used for frontend comparisons (showing courses, creator badge)
- This dual-ID approach ensures proper data integrity and frontend functionality

---

## Algorithm: Smart Common Course Scheduling

**Location**: [src/lib/actions/timetable.actions.ts:606-808](../src/lib/actions/timetable.actions.ts)

### Step 1: Collect All Courses

```typescript
// Get all unique courses from all members
const allCourseCodes = new Set<string>();
group.members.forEach((member) => {
  member.courseCodes?.forEach((code) => allCourseCodes.add(code));
});
```

### Step 2: Identify Common Courses

```typescript
// Build map: courseCode -> list of members taking it
const courseToMembers = new Map<string, string[]>();

// Identify courses taken by 2+ members
const commonCourses = new Set<string>();
courseToMembers.forEach((members, code) => {
  if (members.length > 1) {
    commonCourses.add(code);
  }
});
```

### Step 3: Process Courses (Common First)

```typescript
// Sort: common courses first, then unique courses
const commonCoursesFirst = coursesToProcess.sort((a, b) => {
  const aCommon = commonCourses.has(a) ? 0 : 1;
  const bCommon = commonCourses.has(b) ? 0 : 1;
  return aCommon - bCommon;
});
```

### Step 4: Assign Indexes

**For Common Courses:**
```typescript
// Find ONE index that works for ALL members taking this course
for (const index of course.indexes) {
  let validForAll = true;

  // Check against each member's current schedule
  for (const memberId of membersTaking) {
    const memberSchedule = memberTimetables.get(memberId);

    // Check for conflicts with already assigned courses
    for (const assigned of memberSchedule) {
      if (indexesConflict(index, assignedIndex)) {
        validForAll = false;
        break;
      }
    }
  }

  if (validForAll) {
    // Assign this index to ALL members taking this course
    for (const memberId of membersTaking) {
      memberTimetables.get(memberId).push({
        courseCode: course.code,
        indexNumber: index.indexNumber
      });
    }
    break;
  }
}
```

**For Unique Courses:**
```typescript
// Just find any non-conflicting index for that one member
const memberId = membersTaking[0];
const memberSchedule = memberTimetables.get(memberId);

for (const index of course.indexes) {
  let hasConflict = false;

  for (const assigned of memberSchedule) {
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
    break;
  }
}
```

### Step 5: Return Results

```typescript
return {
  memberTimetables: [
    {
      userId: "123",
      username: "Alice",
      courses: [
        { courseCode: "CZ2004", indexNumber: "10714", classes: [...] }
      ]
    }
  ],
  commonCourses: ["CZ2004", "SC3061"],
  commonCourseIndexes: {
    "CZ2004": "10714",
    "SC3061": "20156"
  }
};
```

---

## API Routes

### POST /api/timetable/group
**Create a new group**

Request:
```json
{
  "name": "CS Study Group",
  "description": "Y2S2 planning",
  "semester": "AY2024-25 Sem 2",
  "isPrivate": false,
  "courseCodes": ["CZ2004", "SC3061"]
}
```

Response:
```json
{
  "_id": "...",
  "name": "CS Study Group",
  "inviteCode": "ABC12345",
  "members": [...],
  ...
}
```

---

### GET /api/timetable/group
**Get user's groups**

Response:
```json
[
  {
    "_id": "...",
    "name": "CS Study Group",
    "inviteCode": "ABC12345",
    "members": [...],
    "semester": "AY2024-25 Sem 2"
  }
]
```

---

### POST /api/timetable/group/join
**Join group via invite code**

Request:
```json
{
  "inviteCode": "ABC12345",
  "courseCodes": ["CZ2004", "BT2404"]
}
```

---

### GET /api/timetable/group/join?inviteCode=ABC12345
**Get group info for join page**

Response:
```json
{
  "_id": "...",
  "name": "CS Study Group",
  "description": "Y2S2 planning",
  "semester": "AY2024-25 Sem 2",
  "members": [...]
}
```

---

### PATCH /api/timetable/group/[groupId]
**Update group or member courses**

Update courses:
```json
{
  "action": "updateCourses",
  "courseCodes": ["CZ2004", "SC3061", "BT2404"]
}
```

Remove member:
```json
{
  "action": "removeMember",
  "memberUserId": "user123"
}
```

Update group settings (creator only):
```json
{
  "name": "Updated Name",
  "description": "New description"
}
```

---

### DELETE /api/timetable/group/[groupId]
**Delete group (creator only)**

---

### POST /api/timetable/group/[groupId]/generate
**Generate optimized timetables**

Response:
```json
{
  "memberTimetables": [
    {
      "userId": "user123",
      "username": "Alice",
      "courses": [
        {
          "courseCode": "CZ2004",
          "courseName": "Human Computer Interaction",
          "indexNumber": "10714",
          "classes": [
            {
              "type": "LEC/STUDIO",
              "group": "SCL4",
              "day": "MON",
              "time": "1230-1420",
              "venue": "ONLINE",
              "weeks": "Teaching Wk10"
            }
          ]
        }
      ]
    }
  ],
  "commonCourses": ["CZ2004"],
  "commonCourseIndexes": {
    "CZ2004": "10714"
  }
}
```

Error (conflict):
```json
{
  "error": "Cannot find a common index for course CZ2004 that works for all 3 members taking it. Try adjusting other courses."
}
```

---

## Components

### GroupTimetableGrid
**File**: [src/components/timetable/GroupTimetableGrid.tsx](../src/components/timetable/GroupTimetableGrid.tsx)

Extended version of TimetableGrid with:
- User avatars for each class
- Common course highlighting (blue background)
- Tooltips showing member names
- Current user ring border highlight

Props:
```typescript
interface GroupTimetableGridProps {
  courses: TimetableCourse[];
  currentUserId: string;
  groupMembers: MemberInfo[];
  memberTimetables: MemberTimetable[];
  commonCourseIndexes: Record<string, string>;
}
```

Features:
- Color-coded avatars per user
- Initials displayed in avatars
- Hover to see full name
- Blue background for common classes
- "✓ Common class" indicator

---

## Pages

### /timetable/group
**Group list page**

Features:
- List all groups user is member of
- Show creator crown icon
- Display member count
- Links to create/join

---

### /timetable/group/new
**Create new group**

Features:
- Group name, description, semester
- Private/public toggle
- Course selection with CourseCombobox
- Add/remove course fields

---

### /timetable/group/join
**Join group via invite**

Features:
- Enter invite code
- Preview group info
- Add your courses
- Join button

URL parameter support:
```
/timetable/group/join?code=ABC12345
```

---

### /timetable/group/[groupId]
**Group detail & timetable view**

Features:
1. **Group Info Section**
   - Invite code with copy button
   - Your courses with edit dialog
   - Member list with avatars

2. **Generate Button**
   - "Generate Group Timetables" button
   - Warning banner if members haven't added courses
   - Loading state with spinner
   - Success/error feedback
   - Console logging for debugging

3. **Timetable Display**
   - GroupTimetableGrid component
   - Shows current user's timetable
   - Common courses highlighted
   - Member avatars on shared classes

4. **Conflict Resolution**
   - Error card with detailed message
   - Step-by-step resolution guide
   - Regenerate after fixing

5. **Management Actions**
   - Remove members (creator only)
   - Delete group (creator only)
   - Edit courses (all members)
   - Copy invite link

---

## User Flow

### Creating a Group

1. Click "Group Timetables" → "Create New Group"
2. Enter group details (name, semester)
3. Add your courses
4. Click "Create Group"
5. Share invite code with friends

### Joining a Group

1. Receive invite link from friend
2. Click link or go to "Join with Invite Code"
3. Enter invite code
4. View group info
5. Add your courses
6. Click "Join Group"

### Generating Timetables

1. Ensure all members have added courses
2. Click "Generate Group Timetables"
3. System analyzes all courses
4. Assigns common indexes for shared courses
5. Displays personalized timetable for each member

### Handling Conflicts

**If generation fails:**

1. Read error message (shows conflicting courses)
2. Members update their course lists
3. Remove or change conflicting courses
4. Click "Generate" again
5. Repeat until successful

---

## Example Scenario

### Setup
- **Group**: "CS Y2S2 Group"
- **Members**: Alice, Bob, Charlie

### Course Lists
- **Alice**: CZ2004, SC3061, BT2404
- **Bob**: CZ2004, SC3061, MH3511
- **Charlie**: CZ2004, CE4041

### Common Courses
- **CZ2004** (all 3 members)
- **SC3061** (Alice, Bob)

### Algorithm Result

1. **Process CZ2004 (common to 3)**
   - Find index that works for Alice, Bob, AND Charlie
   - Assign "10714" to all three

2. **Process SC3061 (common to 2)**
   - Find index that works for Alice AND Bob
   - Assign "20156" to both
   - (Charlie doesn't have this course)

3. **Process unique courses**
   - BT2404 (Alice only): Any valid index
   - MH3511 (Bob only): Any valid index
   - CE4041 (Charlie only): Any valid index

### Result Display

**Alice's Timetable:**
- CZ2004 (10714) - Shows 3 avatars (Alice, Bob, Charlie)
- SC3061 (20156) - Shows 2 avatars (Alice, Bob)
- BT2404 (random) - Shows 1 avatar (Alice)

**Bob's Timetable:**
- CZ2004 (10714) - Shows 3 avatars (Alice, Bob, Charlie)
- SC3061 (20156) - Shows 2 avatars (Alice, Bob)
- MH3511 (random) - Shows 1 avatar (Bob)

**Charlie's Timetable:**
- CZ2004 (10714) - Shows 3 avatars (Alice, Bob, Charlie)
- CE4041 (random) - Shows 1 avatar (Charlie)

**Common Course Info Box:**
```
Common Courses
These courses are scheduled at the same time for multiple members:
• CZ2004 - Index 10714
• SC3061 - Index 20156
```

---

## Error Messages

### No Common Index Found
```
Cannot find a common index for course CZ2004 that works for all 3 members taking it. Try adjusting other courses.
```

**Cause**: All indexes of CZ2004 conflict with other courses in at least one member's schedule.

**Solution**:
1. Check which other courses members have
2. Try removing one conflicting course
3. Regenerate

---

### No Valid Index for Member
```
Cannot find a valid index for course BT2404 for member user123
```

**Cause**: All indexes of BT2404 conflict with courses already assigned to this member.

**Solution**:
1. Member should remove one conflicting course
2. Or select different courses
3. Regenerate

---

### No Courses Added
```
No courses added by group members
```

**Cause**: All members have empty course lists.

**Solution**: Each member should add at least one course.

---

## Technical Details

### Invite Code Generation
- 8 characters (A-Z, 0-9)
- Unique check in database
- Regenerate on collision (rare)

### Avatar Colors
- Consistent per user ID
- 8 color options (red, blue, green, yellow, purple, pink, indigo, orange)
- Hash-based selection

### Performance
- Algorithm complexity: O(n × i^n) where i = avg indexes per course
- Early termination on impossible scenarios
- Enriched course data with full class details
- Efficient conflict checking

---

## Future Enhancements

1. **Backtracking Algorithm**
   - Try all possible combinations for better results
   - More likely to find solutions for complex schedules

2. **Preference System**
   - Members can mark preferred time slots
   - System tries to optimize for preferences

3. **Multiple Solutions**
   - Show top 3 best combinations
   - Let group vote on preferred option

4. **Real-time Collaboration**
   - WebSocket updates when members change courses
   - Live regeneration

5. **Free Time Finder**
   - Show common free slots for all members
   - Suggest meeting times

6. **Export Options**
   - Download as PDF
   - Add to Google Calendar
   - Share via link

---

## Testing Checklist

### Group Creation
- [ ] Can create group with courses
- [ ] Invite code is unique and displayed
- [ ] Creator is added as first member
- [ ] Can create private group

### Joining
- [ ] Can join with valid invite code
- [ ] Cannot join with invalid code
- [ ] Cannot join same group twice
- [ ] Courses are saved on join

### Generation
- [ ] Generates timetable with common courses
- [ ] Common courses have same index for all members
- [ ] Unique courses get any valid index
- [ ] Error message on conflicts
- [ ] Returns full course details with classes

### UI
- [ ] Avatars display correctly
- [ ] Common classes highlighted
- [ ] Tooltips show member names
- [ ] Current user has ring border
- [ ] Copy invite link works

### Member Management
- [ ] Creator can remove members
- [ ] Creator cannot remove self
- [ ] Members can leave
- [ ] Creator cannot leave (must delete)
- [ ] Delete group removes all data

### Course Updates
- [ ] Members can update their courses
- [ ] Timetable clears after update
- [ ] Regenerate works after update

---

## Error Handling & Debugging

### Console Logging

The system includes comprehensive console logging for debugging:

**Group Detail Page** (`/timetable/group/[groupId]`):
```javascript
// Member lookup
console.log('Looking for current user:', userId);
console.log('Current member found:', currentMember);

// Generation process
console.log('Generating timetables for group:', groupId);
console.log('Generate response status:', response.status);
console.log('Generate response data:', data);

// Rendering
console.log('Render - Is Creator:', isCreator);
console.log('Render - Current member:', currentMember);
console.log('Render - My timetable:', myTimetable);
```

**API Route** (`/api/timetable/group/[groupId]/generate`):
```javascript
console.log('Generating timetables for group:', groupId, 'by user:', userId);
console.log('Generation result:', result.success ? 'Success' : 'Failed');
```

### Error Messages

All actions now include proper error handling:

✅ **Generate Timetables**
- Validates response format
- Shows detailed error in toast notification
- Displays error card with resolution steps
- Logs errors to console

✅ **Update Courses**
- Catches API errors
- Shows user-friendly error message
- Logs to console for debugging

✅ **Remove Member**
- Validates permissions
- Shows error if unauthorized
- Confirms success/failure

✅ **Delete Group**
- Requires confirmation
- Shows error if failed
- Redirects on success

### Warning Banners

**Members Without Courses**:
```
⚠️ Some members haven't added courses yet
Members without courses: Alice, Bob
```

Shows yellow warning banner above generate button if any member has empty course list.

### Response Validation

```typescript
// Validate response format
if (!data || !data.memberTimetables) {
  throw new Error('Invalid response format from server');
}
```

Prevents silent failures by checking response structure.

---

## Troubleshooting

### Issue: "Cannot find common index"
**Symptoms**: Generation fails with error about common courses

**Causes**:
- One or more members have too many courses
- Common courses conflict with other courses
- No valid index exists for all members

**Solutions**:
1. Check error message for specific conflicting courses
2. Ask members to remove conflicting courses
3. Try reducing total course count
4. Consider splitting into smaller groups

### Issue: Courses not showing in "Your Courses"
**Symptoms**: "No courses added yet" shows despite adding courses

**Causes**:
- Group created before clerkId field was added
- Member data missing clerkId field
- Frontend using wrong ID for lookup

**Solutions**:
1. Delete the old group
2. Create a new group (will include clerkId fields)
3. Check console logs for member lookup process
4. Verify `currentMember.clerkId === userId`

### Issue: Timetable not appearing after generation
**Symptoms**: Generation succeeds (200 status) but no timetable displays

**Causes**:
- Frontend using wrong userId for timetable lookup
- Response data format mismatch
- Member clerkId not matching

**Solutions**:
1. Check console logs for "My timetable" value
2. Verify response includes `memberTimetables` array
3. Confirm `myTimetable.userId` matches current user's clerkId
4. Check that API returns clerkId (not MongoDB _id)

### Issue: Avatar colors wrong
**Cause**: Using inconsistent ID for hash function

**Solution**: Ensure using clerkId for avatar color generation

### Issue: Creator badge not showing
**Cause**: Comparing wrong IDs (MongoDB vs Clerk)

**Solution**: Compare `group.creatorClerkId === userId` (not creatorId)

### Issue: Invite code not working
**Causes**:
- Code doesn't exist in database
- Group was deleted
- Typo in code entry

**Solutions**:
1. Verify code exists with API call
2. Check if group still exists
3. Try creating new group with new code

### Issue: Build error "useSearchParams() should be wrapped in suspense"
**Cause**: Next.js 15 requires Suspense boundary for useSearchParams()

**Solution**: Already fixed - join page wrapped in Suspense component

---

## Technical Implementation Notes

### Next.js 15 Compatibility

**Async Params**:
All dynamic routes use proper async param handling:
```typescript
// API Routes
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> }
) {
  const { groupId } = await params;
  // use groupId...
}

// Client Components
export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  // use id...
}
```

**Suspense Boundaries**:
Join page wrapped in Suspense for useSearchParams():
```typescript
export default function JoinGroupPage() {
  return (
    <Suspense fallback={<LoadingUI />}>
      <JoinGroupContent />
    </Suspense>
  );
}
```

### MongoDB Index Optimization

Removed duplicate index on `inviteCode` field:
```typescript
// BEFORE (caused warning)
inviteCode: { type: String, required: true, unique: true },
TimetableGroupSchema.index({ inviteCode: 1 }); // Duplicate!

// AFTER (correct)
inviteCode: { type: String, required: true, unique: true },
// Index automatically created by unique constraint
```

---

## Changelog

### v1.1 - Production Ready (Current)

**Bug Fixes**:
- ✅ Fixed courses not displaying in "Your Courses" section
- ✅ Fixed timetable not appearing after successful generation
- ✅ Fixed MongoDB duplicate index warning on inviteCode
- ✅ Fixed Next.js 15 async params compatibility
- ✅ Fixed useSearchParams Suspense boundary error
- ✅ Fixed creator badge and "You" badge not showing
- ✅ Fixed avatar colors using inconsistent IDs

**Improvements**:
- ✅ Added comprehensive console logging for debugging
- ✅ Added response validation for all API calls
- ✅ Added warning banner for members without courses
- ✅ Enhanced error messages with fallbacks
- ✅ Improved error handling for all button actions
- ✅ Added proper Suspense boundary for join page
- ✅ Updated all ID comparisons to use clerkId

**Database Changes**:
- ✅ Added `clerkId` field to group members
- ✅ Added `creatorClerkId` field to groups
- ✅ Removed duplicate index on inviteCode

### v1.0 - Initial Release

**Features**:
- Group creation with invite codes
- Course-based joining
- Smart timetable generation
- Visual timetable display
- Member management
- Conflict resolution

---

## Conclusion

The Group Timetable feature provides intelligent collaborative scheduling with:

**✅ Core Features**:
- Automatically identifying common courses
- Assigning same indexes for shared classes
- Visual feedback with avatars and highlighting
- Clear error messages with resolution steps
- Easy sharing via invite links

**✅ Developer Experience**:
- Comprehensive error handling
- Console logging for debugging
- Proper Next.js 15 compatibility
- Response validation
- Warning banners for user guidance

**✅ User Experience**:
- Intuitive UI with loading states
- Real-time feedback via toast notifications
- Detailed error messages with solutions
- Suspense boundaries for smooth loading
- Member course visibility

**Production Ready**: All known issues resolved, comprehensive error handling in place, and full Next.js 15 compatibility.

This saves students hours of manual coordination and ensures friends can attend classes together, with a robust and debuggable implementation.
