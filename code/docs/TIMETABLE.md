# Timetable System Documentation

## Overview

The ModConnect timetable system allows students to automatically generate conflict-free course schedules. The system analyzes all available course indexes and generates every possible combination where no classes overlap, making it easy for students to find the perfect schedule.

## Features

### ✅ Implemented (Individual Timetables)

- **Smart Course Selection**: Searchable dropdown with all available courses
- **Automatic Conflict Detection**: Algorithm checks for time overlaps across all indexes
- **Multiple Combinations**: Generates all possible non-conflicting schedules
- **Visual Grid Display**: Weekly timetable view matching NTU's format
- **Detailed Error Messages**: Shows which courses conflict and suggests what to remove
- **Save & Manage**: Save multiple timetables, set one as active

### 🚧 Planned (Group Timetables)

- Collaborative timetable planning
- Share timetables with friends
- Find common free time slots
- Group scheduling recommendations

---

## Architecture

### Database Models

#### Timetable Model
```typescript
interface ITimetable {
  name: string;              // "My Semester 2 Schedule"
  semester: string;          // "AY2024-25 Sem 2"
  type: 'individual' | 'group';
  ownerId: ObjectId;         // userId for individual, groupId for group
  courses: ITimetableCourse[];
  isActive: boolean;         // Only one active timetable per user
  createdAt: Date;
  updatedAt: Date;
}

interface ITimetableCourse {
  courseCode: string;        // "CZ2004"
  indexNumber: string;       // "10714"
}
```

#### Course Model (Reference)
```typescript
interface ICourse {
  code: string;              // "CZ2004"
  name: string;              // "Human Computer Interaction"
  indexes: ICourseIndex[];   // Multiple index options
}

interface ICourseIndex {
  indexNumber: string;       // "10714"
  classes: ICourseClass[];   // LEC, TUT, LAB sessions
}

interface ICourseClass {
  type: string;              // "LEC/STUDIO", "TUT", "LAB"
  group: string;             // "SCL4", "TEL1"
  day: string;               // "MON", "TUE", "WED", "THU", "FRI", "SAT"
  time: string;              // "0930-1120"
  venue: string;             // "LT20", "HWLAB2", "ONLINE"
  weeks: string;             // "Teaching Wk1-9,11-13"
}
```

### File Structure

```
src/
├── lib/actions/
│   └── timetable.actions.ts        # All timetable business logic
├── app/
│   ├── api/
│   │   ├── courses/route.ts        # GET all courses
│   │   └── timetable/
│   │       ├── route.ts            # GET/POST timetables
│   │       ├── generate/route.ts   # POST generate combinations
│   │       └── [id]/route.ts       # GET/PATCH/DELETE specific timetable
│   └── timetable/
│       ├── page.tsx                # List all timetables
│       ├── new/page.tsx            # Create new timetable
│       └── [id]/
│           ├── page.tsx            # View timetable details
│           └── TimetableActions.tsx # Delete/set active actions
├── components/timetable/
│   ├── CourseCombobox.tsx          # Searchable course selector
│   ├── TimetableGrid.tsx           # Weekly grid view
│   └── TimetableCard.tsx           # Combination preview card
└── models/
    ├── timetable.models.ts         # Timetable schema
    └── timetableGroup.models.ts    # Group schema (future)
```

---

## Core Algorithm

### Conflict-Free Timetable Generation

Location: `src/lib/actions/timetable.actions.ts:555-723`

#### Algorithm Overview

The system uses a **backtracking algorithm** to generate all valid timetable combinations:

```
1. For each course:
   - Fetch all available indexes from database

2. For each possible combination:
   - Try each index for the current course
   - Check if it conflicts with already selected indexes
   - If no conflict → continue to next course
   - If conflict → try different index

3. When all courses have selected indexes:
   - Save this combination

4. Continue until all combinations found (max 1000)
```

#### Time Slot Parsing

```typescript
// Parse "0930-1120" to minutes from midnight
function parseTime(timeStr: string) {
  const [startStr, endStr] = timeStr.split('-');
  const startHour = parseInt(startStr.substring(0, 2));  // 09
  const startMin = parseInt(startStr.substring(2));      // 30

  return {
    start: startHour * 60 + startMin,  // 570 minutes
    end: endHour * 60 + endMin          // 680 minutes
  };
}
```

#### Conflict Detection

```typescript
function timeSlotsOverlap(time1: string, time2: string): boolean {
  const slot1 = parseTime(time1);  // 0930-1120
  const slot2 = parseTime(time2);  // 1030-1220

  // Overlaps if one starts before the other ends
  return (slot1.start < slot2.end && slot2.start < slot1.end);
  // Result: true (930 < 1220 && 1030 < 1120)
}

function indexesConflict(index1, index2): boolean {
  for (const class1 of index1.classes) {
    for (const class2 of index2.classes) {
      if (class1.day === class2.day &&
          timeSlotsOverlap(class1.time, class2.time)) {
        return true;  // Found conflict
      }
    }
  }
  return false;  // No conflicts
}
```

#### Detailed Error Analysis

When no valid combinations are found, the system analyzes conflicts:

```typescript
function analyzeConflicts(courseData) {
  // Find which courses conflict with each other
  // Identify the most problematic course
  // Provide actionable suggestions

  // Example output:
  // "CZ2004 conflicts with SC3061 on MON 1230-1420"
  // "Try removing CZ2004 (conflicts with 2 courses)"
}
```

**Example Error Message:**

```
❌ Time Conflicts Detected

The following courses have conflicting schedules:

• CZ2004 vs SC3061
  Conflict on MON: 1230-1420 (LEC/STUDIO) overlaps with 1230-1420 (LEC/STUDIO)

• CZ2004 vs BT2404
  Conflict on TUE: 1630-1720 (TUT) overlaps with 1630-1720 (TUT)

Suggestions to resolve:
• Try removing CZ2004 (conflicts with 2 courses)
• Or try removing SC3061
```

---

## API Routes

### GET /api/courses
Fetch all available courses for selection.

**Query Parameters:**
- `search` (optional): Filter by course code or name

**Response:**
```json
{
  "courses": [
    {
      "code": "CZ2004",
      "name": "Human Computer Interaction",
      "school": "SCSE",
      "au": 3,
      "year": 2
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 100,
    "total": 150,
    "pages": 2
  }
}
```

### POST /api/timetable/generate
Generate all valid timetable combinations.

**Request:**
```json
{
  "courseCodes": ["CZ2004", "SC3061", "BT2404"]
}
```

**Response (Success):**
```json
{
  "totalCombinations": 12,
  "combinations": [
    {
      "id": 0,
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
  "maxReached": false
}
```

**Response (Conflict):**
```json
{
  "error": "❌ Time Conflicts Detected\n\n...",
  "conflicts": [
    {
      "course1": "CZ2004",
      "course2": "SC3061",
      "severity": "complete",
      "details": [...]
    }
  ]
}
```

### POST /api/timetable
Save a selected timetable.

**Request:**
```json
{
  "name": "My Timetable",
  "semester": "AY2024-25 Sem 2",
  "courses": [
    {
      "courseCode": "CZ2004",
      "indexNumber": "10714"
    },
    {
      "courseCode": "SC3061",
      "indexNumber": "20156"
    }
  ]
}
```

**Response:**
```json
{
  "_id": "65f1a2b3c4d5e6f7g8h9i0j1",
  "name": "My Timetable",
  "semester": "AY2024-25 Sem 2",
  "type": "individual",
  "courses": [...],
  "isActive": true,
  "createdAt": "2025-10-03T14:30:00Z"
}
```

### GET /api/timetable
Get user's timetables.

**Query Parameters:**
- `semester` (optional): Filter by semester

**Response:**
```json
[
  {
    "_id": "65f1a2b3c4d5e6f7g8h9i0j1",
    "name": "My Timetable",
    "semester": "AY2024-25 Sem 2",
    "isActive": true,
    "courses": [...]
  }
]
```

### GET /api/timetable/[id]
Get specific timetable details.

### PATCH /api/timetable/[id]
Update timetable name or set as active.

**Request (Set Active):**
```json
{
  "setActive": true
}
```

**Request (Update Name):**
```json
{
  "name": "Updated Name"
}
```

### DELETE /api/timetable/[id]
Delete a timetable.

---

## Server Actions

### `generateTimetableCombinations(courseCodes: string[])`
Generates all non-conflicting timetable combinations.

**Algorithm Steps:**
1. Validate all courses exist in database
2. Check each course has available indexes
3. Use backtracking to generate combinations
4. If no combinations found, analyze conflicts
5. Return combinations or detailed error

**Returns:**
```typescript
{
  success: boolean;
  data?: {
    totalCombinations: number;
    combinations: TimetableCombination[];
    maxReached: boolean;
  };
  error?: string;
  conflicts?: ConflictDetail[];
}
```

### `createTimetable(clerkId, data)`
Saves a timetable and sets it as active.

- Deactivates all other user timetables
- Creates new timetable with selected courses
- Returns serialized timetable

### `getUserTimetables(clerkId, semester?)`
Fetches all timetables for a user.

- Filters by semester if provided
- Sorts by isActive (active first), then by createdAt

### `getTimetableWithDetails(clerkId, timetableId)`
Fetches timetable with full course details and class schedules.

**Process:**
1. Get timetable from database
2. For each course in timetable:
   - Fetch full course details
   - Find the specific index
   - Extract class schedule
3. Return timetable + enriched course data

### `updateTimetable(clerkId, timetableId, updates)`
Updates timetable name or courses.

### `setActiveTimetable(clerkId, timetableId)`
Sets a timetable as active (deactivates others).

### `deleteTimetable(clerkId, timetableId)`
Deletes a timetable.

---

## Components

### CourseCombobox

Location: `src/components/timetable/CourseCombobox.tsx`

**Features:**
- Searchable dropdown using shadcn Command component
- Debounced API calls (300ms delay)
- Search by course code or name
- Shows course code + full name
- Auto-uppercase selected values

**Usage:**
```tsx
<CourseCombobox
  value={courseCode}
  onValueChange={(value) => setCourseCode(value)}
  placeholder="Select a course..."
/>
```

### TimetableGrid

Location: `src/components/timetable/TimetableGrid.tsx`

**Features:**
- Weekly grid view (MON-SAT)
- Time slots from 0800-2330
- Automatic rowspan calculation for multi-hour classes
- Shows: course code, type, group, venue, time, weeks

**Props:**
```typescript
interface TimetableGridProps {
  courses: TimetableCourse[];
}
```

**Time Slot Format:**
```
TIME\DAY | MON | TUE | WED | ...
0800-0830|     |     |     |
0830-0930| CZ2004 LEC/STUDIO SCL4
         | ONLINE
         | 0830to1020
         | Teaching Wk10
```

### TimetableCard

Location: `src/components/timetable/TimetableCard.tsx`

**Features:**
- Shows combination summary
- Lists all courses with indexes
- Shows days with classes
- Preview and select buttons

**Usage:**
```tsx
<TimetableCard
  combination={combination}
  onSelect={() => handleSelect(combination)}
  onPreview={() => handlePreview(combination)}
/>
```

---

## User Flow

### Creating a Timetable

1. **Navigate to Create Page**
   - Click "Timetable" in navbar
   - Click "Create New Timetable"

2. **Select Courses**
   - Click course selector dropdown
   - Type to search (e.g., "CZ" or "Computer")
   - Select course from list
   - Add more courses with "+ Add Another Course"

3. **Generate Combinations**
   - Enter timetable name
   - Select semester
   - Click "Generate Timetables"

4. **Review Results**
   - Browse all valid combinations
   - Click "Preview" to see weekly grid
   - Click "Select" to choose combination

5. **Save Timetable**
   - Preview shows in expanded view
   - Click "Save Timetable"
   - Redirected to timetable view page

### Handling Conflicts

If courses conflict:
1. Error message shows which courses conflict
2. Lists specific days and times
3. Suggests which course to remove
4. User can remove course and regenerate

### Managing Timetables

- **View All**: `/timetable` - List of saved timetables
- **View Details**: `/timetable/[id]` - Weekly grid + course list
- **Set Active**: Mark one timetable as active (star icon)
- **Delete**: Remove unwanted timetables

---

## Database Queries

### Key Queries

**Find Course with Indexes:**
```typescript
const course = await Course.findOne({ code: courseCode }).lean();
const index = course.indexes.find(idx => idx.indexNumber === indexNumber);
```

**Create Timetable:**
```typescript
await Timetable.updateMany(
  { ownerId: userId, type: 'individual' },
  { isActive: false }
);

await Timetable.create({
  name,
  semester,
  type: 'individual',
  ownerId: userId,
  courses,
  isActive: true
});
```

**Get User Timetables:**
```typescript
await Timetable.find({
  ownerId: userId,
  type: 'individual',
  ...(semester && { semester })
}).sort({ isActive: -1, createdAt: -1 });
```

### Indexes

```typescript
// Timetable indexes
TimetableSchema.index({ ownerId: 1, type: 1 });
TimetableSchema.index({ semester: 1 });
TimetableSchema.index({ isActive: 1 });
```

---

## Performance Considerations

### Algorithm Complexity

**Time Complexity:**
- Best case: O(n) - First combination works
- Average case: O(n × i^n) where i = avg indexes per course
- Worst case: Limited by maxCombinations = 1000

**Example:**
- 5 courses, each with 5 indexes
- Possible combinations: 5^5 = 3,125
- System checks up to 1,000 combinations
- Typical generation time: < 2 seconds

### Optimizations

1. **Early Termination**: Stop at 1,000 combinations
2. **Lean Queries**: Use `.lean()` for read-only data
3. **Debounced Search**: 300ms delay for course search
4. **Limited Results**: Max 100 courses in search

### Scalability

**Current Limits:**
- Max 1,000 combinations generated
- Max 100 courses in search results
- No limit on courses per timetable

**Future Improvements:**
- Cache course data in memory
- Paginate combination results
- Background job for complex schedules

---

## Testing Scenarios

### Test Cases

1. **Valid Combination**
   - Input: CZ2004, SC3061 (non-conflicting)
   - Expected: Multiple combinations generated

2. **Complete Conflict**
   - Input: CZ2004, SC3061 (all indexes conflict)
   - Expected: Detailed error with suggestions

3. **Single Course**
   - Input: CZ2004
   - Expected: All index options shown

4. **Many Courses**
   - Input: 8+ courses
   - Expected: Limited to 1,000 combinations

5. **Invalid Course**
   - Input: INVALID999
   - Expected: "Courses not found: INVALID999"

6. **Empty Input**
   - Input: []
   - Expected: "No valid course codes provided"

---

## Future Enhancements

### Group Timetables (Planned)

**Features:**
- Create group with friends
- Each member adds their courses
- System finds common free slots
- Suggests meeting times
- Group scheduling recommendations

**Database:**
```typescript
interface ITimetableGroup {
  name: string;
  description?: string;
  semester: string;
  creatorId: ObjectId;
  members: {
    userId: ObjectId;
    username: string;
    joinedAt: Date;
  }[];
  isPrivate: boolean;
}
```

**Algorithm:**
Find overlapping free slots:
1. Get all members' timetables
2. For each time slot:
   - Check if ALL members are free
3. Return common free slots

### Additional Features

- **Export**: Download as PDF/iCal
- **Import**: Import from NTU STARS
- **Notifications**: Alert when seats available in preferred index
- **Smart Suggestions**: Recommend lunch breaks, minimize travel time
- **Exam Schedule**: Show exam dates alongside classes
- **Wishlist**: Save preferred courses, auto-generate when available

---

## Troubleshooting

### Common Issues

**Issue: No combinations found**
- Check if courses actually conflict
- Review error message for specific conflicts
- Try removing suggested course

**Issue: Slow generation**
- Limit to 5-6 courses at a time
- Some course combinations have many indexes

**Issue: Wrong course selected**
- System converts to uppercase automatically
- Check course code matches exactly

**Issue: Timetable not saving**
- Ensure timetable name is provided
- Check authentication status
- Verify courses still exist in database

### Debug Tips

```typescript
// Enable debug logging in actions
console.log('Generating combinations for:', courseCodes);
console.log('Found courses:', courses.length);
console.log('Valid combinations:', validCombinations.length);
```

---

## Conclusion

The ModConnect timetable system provides an intelligent, automated solution for course scheduling. By analyzing all possible combinations and detecting conflicts, it saves students hours of manual planning and ensures they get a workable schedule.

**Key Benefits:**
- ✅ Eliminates manual conflict checking
- ✅ Shows ALL possible schedules
- ✅ Clear error messages with suggestions
- ✅ Easy course selection with search
- ✅ Visual weekly grid view
- ✅ Save and manage multiple options

**Next Steps:**
- Implement group timetables for collaborative planning
- Add export functionality for calendar apps
- Integrate exam schedules
- Build mobile-responsive optimizations
