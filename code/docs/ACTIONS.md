# Server Actions Documentation

## Overview

This document describes all **Next.js Server Actions** in the ModConnect application. Server actions are server-side functions that can be called directly from client components, providing a seamless bridge between frontend and backend.

**Location**: `src/lib/actions/`

All server actions use the `'use server'` directive and handle database operations through Mongoose.

---

## Table of Contents

1. [Forum Actions](#forum-actions)
2. [User Actions](#user-actions)
3. [User Sync Actions](#user-sync-actions)
4. [Onboarding Actions](#onboarding-actions)
5. [Timetable Actions](#timetable-actions-incomplete)

---

## Forum Actions

**File**: [src/lib/actions/forum.actions.ts](../src/lib/actions/forum.actions.ts)

Handles all forum-related operations including threads, comments, votes, courses, and professors.

### Thread Management

#### `createThread(clerkId, data)`

Creates a new discussion thread.

**Parameters**:
```typescript
{
  clerkId: string,
  data: {
    title: string,
    content: string,
    forumType: 'course' | 'professor',
    forumId: string,
    type: 'discussion' | 'notes' | 'question' | 'review',
    tags?: string[],
    attachments?: any[]
  }
}
```

**Returns**:
```typescript
{
  success: boolean,
  data?: IThread,
  error?: string
}
```

**Logic**:
1. Validates user authentication
2. Fetches forum name (course or professor) for denormalization
3. Creates thread with author info
4. Returns created thread object

---

#### `getThreads(params)`

Fetches threads with filtering and pagination.

**Parameters**:
```typescript
{
  forumType?: 'course' | 'professor',
  forumId?: string,
  type?: string,
  sortBy?: 'recent' | 'popular',
  page?: number,
  limit?: number
}
```

**Returns**:
```typescript
{
  success: boolean,
  data?: {
    threads: IThread[],
    pagination: {
      page: number,
      limit: number,
      total: number,
      pages: number
    }
  },
  error?: string
}
```

**Logic**:
1. Builds query based on filters
2. Sorts by recent (createdAt) or popular (upvotes)
3. Applies pagination
4. Returns threads with pagination metadata

---

#### `getThreadById(threadId)`

Fetches a single thread and increments view count.

**Parameters**:
- `threadId`: string (MongoDB ObjectId)

**Returns**: Thread object or error

**Side Effect**: Increments thread's `views` counter

---

#### `updateThread(clerkId, threadId, updates)`

Updates a thread (author only).

**Parameters**:
```typescript
{
  clerkId: string,
  threadId: string,
  updates: {
    title?: string,
    content?: string,
    tags?: string[]
  }
}
```

**Returns**:
```typescript
{
  success: boolean,
  data?: IThread,
  error?: string
}
```

**Authorization**:
1. Resolves `clerkId` to MongoDB user ID
2. Fetches thread and checks `thread.authorId === user._id`
3. Throws error if not authorized

**Side Effects**:
- Updates `updatedAt` timestamp

**API Endpoint**: `PATCH /api/forum/threads/[threadId]`

---

#### `deleteThread(clerkId, threadId)`

Deletes a thread and all associated data (author only).

**Parameters**:
- `clerkId`: string (Clerk authentication ID)
- `threadId`: string (MongoDB ObjectId)

**Returns**:
```typescript
{
  success: boolean,
  error?: string
}
```

**Cascade Deletes**:
- All comments on the thread (via `Comment.deleteMany({ threadId })`)
- All votes on the thread (via `Vote.deleteMany({ targetId: threadId, targetType: 'thread' })`)
- The thread itself

**Authorization**: Only the thread author can delete (same pattern as update)

**API Endpoint**: `DELETE /api/forum/threads/[threadId]`

---

### Comment Management

#### `createComment(clerkId, data)`

Creates a new comment on a thread (supports nested replies).

**Parameters**:
```typescript
{
  clerkId: string,
  data: {
    content: string,
    threadId: string,
    parentCommentId?: string
  }
}
```

**Side Effects**:
- Increments thread's `commentCount`

---

#### `getComments(threadId)`

Fetches all comments for a thread, sorted by creation time.

**Returns**: Array of comment objects, including nested replies

---

#### `updateComment(clerkId, commentId, content)`

Updates a comment (author only).

**Parameters**:
- `clerkId`: string (Clerk authentication ID)
- `commentId`: string (MongoDB ObjectId)
- `content`: string (new comment text)

**Returns**:
```typescript
{
  success: boolean,
  data?: IComment,
  error?: string
}
```

**Authorization**:
1. Resolves `clerkId` to MongoDB user ID
2. Fetches comment and checks `comment.authorId === user._id`
3. Throws error if not authorized

**Side Effects**:
- Updates `updatedAt` timestamp (if field exists)

**API Endpoint**: `PATCH /api/forum/comments/[commentId]`

---

#### `deleteComment(clerkId, commentId)`

Deletes a comment and associated votes (author only).

**Parameters**:
- `clerkId`: string (Clerk authentication ID)
- `commentId`: string (MongoDB ObjectId)

**Returns**:
```typescript
{
  success: boolean,
  error?: string
}
```

**Side Effects**:
- Decrements thread's `commentCount` (via `Thread.findByIdAndUpdate`)
- Deletes all votes on the comment (via `Vote.deleteMany({ targetId: commentId, targetType: 'comment' })`)
- Deletes the comment itself

**Authorization**: Only the comment author can delete (same pattern as update)

**API Endpoint**: `DELETE /api/forum/comments/[commentId]`

---

### Voting System

#### `voteOnTarget(clerkId, data)`

Handles upvoting/downvoting on threads or comments.

**Parameters**:
```typescript
{
  clerkId: string,
  data: {
    targetId: string,
    targetType: 'thread' | 'comment',
    voteType: 'upvote' | 'downvote'
  }
}
```

**Logic**:
1. Check if user already voted
2. If same vote type → **Remove vote** (toggle off)
3. If different vote type → **Change vote** (swap vote)
4. If no existing vote → **Create vote**
5. Update upvote/downvote counters on target

**Prevents**: Duplicate votes via unique compound index

---

#### `getUserVotes(clerkId, targetIds)`

Fetches user's votes for multiple targets (for UI state).

**Returns**: Map of `targetId → voteType`

```typescript
{
  "thread123": "upvote",
  "thread456": "downvote"
}
```

---

### Course Operations

#### `getCourses(params)`

Fetches courses with search and filtering.

**Parameters**:
```typescript
{
  search?: string,      // Search by code or name
  school?: string,      // Filter by school
  page?: number,
  limit?: number
}
```

**Returns**: Paginated course list with ratings

---

#### `getCourseByCode(courseCode)`

Fetches detailed course information including indexes and schedules.

---

#### `joinCourse(clerkId, courseCode)`

Adds user to course forum.

**Side Effects**:
- Adds course code to user's `joinedCourses`
- Increments course's `memberCount`

**Idempotent**: Won't add duplicate if already joined

---

#### `leaveCourse(clerkId, courseCode)`

Removes user from course forum.

**Side Effects**:
- Removes course code from user's `joinedCourses`
- Decrements course's `memberCount`

---

### Professor Operations

#### `getProfessors(params)`

Fetches professors with search and filtering.

**Parameters**:
```typescript
{
  search?: string,      // Search by name or courses
  school?: string,      // Filter by school
  page?: number,
  limit?: number
}
```

---

#### `getProfessorById(professorId)`

Fetches detailed professor information.

---

#### `followProfessor(clerkId, professorId)`

Follows a professor.

**Side Effects**:
- Adds professor to user's `joinedProfessors`
- Increments professor's `memberCount`

---

#### `unfollowProfessor(clerkId, professorId)`

Unfollows a professor.

**Side Effects**:
- Removes professor from user's `joinedProfessors`
- Decrements professor's `memberCount`

---

### Rating System

#### `createCourseRating(clerkId, data)`

Creates or updates a course rating.

**Parameters**:
```typescript
{
  clerkId: string,
  data: {
    courseCode: string,
    difficulty?: number,    // 1-5
    workload?: number,      // 1-5
    overall: number,        // 1-5 (required)
    review?: string,
    semester: string
  }
}
```

**Logic**:
1. Check if user already rated this course
2. If exists → **Update** existing rating
3. If not → **Create** new rating
4. Recalculate course rating aggregation

**Constraint**: One rating per user per course

---

#### `createProfessorRating(clerkId, data)`

Creates or updates a professor rating (independent of courses).

**Parameters**:
```typescript
{
  clerkId: string,
  data: {
    professorId: string,
    teaching?: number,      // 1-5
    helpfulness?: number,   // 1-5
    overall: number,        // 1-5 (required)
    review?: string,
    semester: string
  }
}
```

**Logic**: Same as course rating but for professors

**Constraint**: One rating per user per professor

---

#### `createRating(clerkId, data)` (Router Function)

Routes to appropriate rating handler based on input.

**Logic**:
- If `professorId` only → `createProfessorRating()`
- If `courseCode` only → `createCourseRating()`
- If both or neither → Error

---

### User Profile Data

#### `getUserData(clerkId)`

Fetches user's forum relationships (joined courses, professors, saved threads).

---

#### `getUserThreads(clerkId)`

Fetches all threads created by user.

---

#### `getUserComments(clerkId)`

Fetches all comments by user with thread context.

**Enrichment**: Includes `threadTitle` for each comment

---

#### `getUserSavedThreads(clerkId)`

Fetches threads saved/bookmarked by user.

---

#### `getUserUpvotes(clerkId)`

Fetches all threads and comments upvoted by user.

**Returns**: Combined array of threads and comments with type indicator

---

#### `saveThread(clerkId, threadId)`

Saves/bookmarks a thread.

**Side Effect**: Adds to user's `savedThreads` array

---

#### `unsaveThread(clerkId, threadId)`

Unsaves/unbookmarks a thread.

**Side Effect**: Removes from user's `savedThreads` array

---

### Internal Helper Functions

#### `updateCourseRating(courseCode)` (private)

Recalculates and updates course rating aggregation.

**Logic**:
1. Fetch all ratings for course
2. Calculate averages for difficulty, workload, overall
3. Update course's `rating` object

Called automatically after rating creation/update.

---

#### `updateProfessorRating(professorId)` (private)

Recalculates and updates professor rating aggregation.

**Logic**: Same as course rating but for professors

---

## User Actions

**File**: [src/lib/actions/user.actions.ts](../src/lib/actions/user.actions.ts)

Handles user profile management and statistics.

### Profile Management

#### `createOrUpdateUser(userData)`

Creates a new user or updates existing user.

**Parameters**:
```typescript
{
  clerkId: string,
  email: string,
  name: string,
  username: string,
  year?: number,
  major?: string
}
```

**Logic**:
- Uses `findOneAndUpdate` with `upsert: true`
- Creates user if not exists, updates if exists
- Preserves optional fields if not provided

---

#### `getCurrentUser(clerkId)`

Fetches current user with timetable groups populated.

**Sync Behavior**: Calls `getUserWithSync` to ensure user exists in database

---

#### `updateUserProfile(clerkId, updates)`

Updates user profile fields.

**Allowed Updates**:
- `name`
- `username`
- `year`
- `major`

---

#### `deleteUserAccount(clerkId)`

Deletes user account and all associated data.

**Cascade Deletes**:
- All threads by user
- All comments by user
- All votes by user
- All ratings by user
- All individual timetables by user
- Removes user from all timetable groups
- Deletes timetable groups created by user

⚠️ **Irreversible Operation**

---

### User Statistics

#### `getUserStats(clerkId)`

Fetches user activity statistics.

**Returns**:
```typescript
{
  karma: number,
  threadsCreated: number,
  commentsPosted: number,
  ratingsGiven: number,
  coursesJoined: number,
  groupsJoined: number,
  savedThreads: number
}
```

---

#### `getUserActivity(clerkId, page, limit)`

Fetches recent user activity (threads and comments combined).

**Returns**: Paginated combined list of threads and comments, sorted by date

---

### Saved Threads

#### `saveThread(clerkId, threadId)`

Saves a thread to user's bookmarks.

---

#### `unsaveThread(clerkId, threadId)`

Removes a thread from user's bookmarks.

---

#### `getSavedThreads(clerkId, page, limit)`

Fetches user's saved threads with pagination.

---

### Search

#### `searchUsers(query, page, limit)`

Searches users by name, username, or email.

**Returns**: Paginated user list sorted by karma

---

## User Sync Actions

**File**: [src/lib/actions/user-sync.actions.ts](../src/lib/actions/user-sync.actions.ts)

Handles synchronization between Clerk authentication and MongoDB database.

### Core Sync Functions

#### `syncUserFromClerk(clerkId)`

Syncs user data from Clerk to MongoDB.

**Logic**:
1. Fetch user from Clerk API
2. Check if user exists in MongoDB
3. If exists → Update email/username only (preserve onboarding data)
4. If not exists → Create new user with temporary data
5. Return sync status and `needsOnboarding` flag

**Returns**:
```typescript
{
  success: boolean,
  data: IUser,
  isNewUser: boolean,
  needsOnboarding: boolean,
  error?: string
}
```

---

#### `getUserWithSync(clerkId)`

Gets user from database, syncing from Clerk if not found.

**Use Case**: Ensures user exists before performing operations

---

#### `ensureUserExists(clerkId)`

Helper that throws error if user sync fails.

---

#### `requireUser(clerkId)`

Gets user or throws authentication error.

**Use Case**: For server actions requiring authenticated user

---

### Onboarding Functions

#### `updateUserOnboardingData(clerkId, data)`

Updates user data during onboarding process.

**Parameters**:
```typescript
{
  clerkId: string,
  data: {
    name?: string,
    year?: number,
    major?: string
  }
}
```

**Validation**: Runs Mongoose validators on update

---

### Utility Functions

#### `serializeUser(user)` (private)

Serializes Mongoose user document for client components.

**Logic**: Converts ObjectIds to strings for JSON serialization

---

## Onboarding Actions

**File**: [src/lib/actions/onboarding.actions.ts](../src/lib/actions/onboarding.actions.ts)

Handles the onboarding flow for new users.

### Main Functions

#### `completeOnboarding(formData)`

Processes onboarding form submission.

**Flow**:
1. Extract form data (name, year, major)
2. Validate required fields and year range (1-4)
3. Sync user from Clerk (create if not exists)
4. Update user with onboarding data
5. Update Clerk's publicMetadata with `onboardingComplete: true`
6. Return success/error

**Parameters**: FormData from Next.js form action

**Returns**:
```typescript
{
  success: boolean,
  message?: string,
  data?: IUser,
  error?: string
}
```

---

#### `getOnboardingStatus(userId)`

Checks if user has completed onboarding.

**Logic**: Reads `onboardingComplete` from Clerk's publicMetadata

**Returns**:
```typescript
{
  success: boolean,
  onboardingComplete: boolean,
  error?: string
}
```

---

## Timetable Actions (⚠️ Incomplete)

**File**: [src/lib/actions/timetable.actions.ts](../src/lib/actions/timetable.actions.ts)

Handles timetable creation and management. **This feature is incomplete.**

### Individual Timetable

#### `createTimetable(clerkId, data)`

Creates an individual timetable.

**Parameters**:
```typescript
{
  clerkId: string,
  data: {
    name: string,
    semester: string,
    courses: {
      courseCode: string,
      indexNumber: string
    }[]
  }
}
```

**Side Effect**: Deactivates other timetables for user

---

#### `getUserTimetables(clerkId, semester?)`

Fetches user's timetables, optionally filtered by semester.

---

#### `getTimetableById(clerkId, timetableId)`

Fetches specific timetable (with ownership check).

---

#### `updateTimetable(clerkId, timetableId, updates)`

Updates timetable name or courses.

---

#### `deleteTimetable(clerkId, timetableId)`

Deletes a timetable (with ownership check).

---

#### `setActiveTimetable(clerkId, timetableId)`

Sets a timetable as active (deactivates others).

---

### Timetable Groups

#### `createTimetableGroup(clerkId, data)`

Creates a collaborative timetable group.

**Parameters**:
```typescript
{
  clerkId: string,
  data: {
    name: string,
    description?: string,
    semester: string,
    isPrivate?: boolean
  }
}
```

**Side Effects**:
- Creator automatically added as first member
- Group added to creator's `timetableGroups`

---

#### `getUserTimetableGroups(clerkId)`

Fetches all groups user is a member of.

---

#### `getTimetableGroupById(clerkId, groupId)`

Fetches group details (requires membership).

---

#### `updateTimetableGroup(clerkId, groupId, updates)`

Updates group settings (creator only).

---

#### `deleteTimetableGroup(clerkId, groupId)`

Deletes group and all associated timetables (creator only).

**Cascade**:
- Removes group from all members' arrays
- Deletes all group timetables

---

#### `joinTimetableGroup(clerkId, groupId)`

Joins a timetable group.

**Side Effects**:
- Adds user to group's `members`
- Adds group to user's `timetableGroups`

**Validation**: Prevents duplicate membership

---

#### `leaveTimetableGroup(clerkId, groupId)`

Leaves a timetable group.

**Restriction**: Creator cannot leave (must delete instead)

---

### Group Timetables

#### `createGroupTimetable(clerkId, groupId, data)`

Creates a timetable within a group.

**Authorization**: Requires group membership

---

#### `getGroupTimetables(clerkId, groupId)`

Fetches all timetables for a group.

**Authorization**: Requires group membership

---

### Validation Utilities

#### `validateCourseIndexes(courses)`

Validates that course codes and index numbers exist.

**Returns**: Array of validation results per course

---

#### `checkTimetableConflicts(courses)`

Checks for schedule conflicts between selected course indexes.

**Logic**:
1. Build schedule map by day and time
2. Detect overlapping classes
3. Return conflict details

**Returns**:
```typescript
{
  hasConflicts: boolean,
  conflicts: [{
    time: string,
    day: string,
    courses: [...]
  }]
}
```

---

#### `searchTimetableGroups(params)`

Searches public timetable groups.

**Parameters**: search, semester, pagination

---

## Common Patterns

### Error Handling

All server actions follow this pattern:

```typescript
try {
  await connectDB();
  // Validation
  // Business logic
  return { success: true, data: result };
} catch (error: any) {
  return { success: false, error: error.message };
}
```

### Authorization

Most actions check user ownership using a two-step ID resolution:

**Pattern**:
```typescript
// 1. Resolve Clerk ID to MongoDB ID
const user = await User.findOne({ clerkId });
if (!user) throw new Error('User not found');

// 2. Compare MongoDB IDs
const resource = await Model.findById(resourceId);
if (resource.authorId.toString() !== user._id.toString()) {
  throw new Error('Not authorized');
}
```

**Why Two IDs?**
- **Clerk ID**: Authentication identifier from Clerk (e.g., `user_abc123`)
- **MongoDB ID**: Database ObjectId for data relationships (e.g., `507f1f77bcf86cd799439011`)
- Server actions receive Clerk ID from authentication
- Database stores MongoDB ID for data ownership
- Actions must resolve Clerk ID → MongoDB ID before authorization checks

**Frontend Authorization**:
```typescript
// Frontend uses UserContext to get MongoDB ID
const { mongoId } = useUser()
const isAuthor = mongoId === thread.authorId  // Both MongoDB IDs
```

**Backend Authorization**:
```typescript
// Backend receives Clerk ID, resolves to MongoDB ID
export async function updateThread(clerkId: string, threadId: string, updates: any) {
  const user = await User.findOne({ clerkId })  // Resolve to MongoDB ID
  const thread = await Thread.findById(threadId)

  if (thread.authorId.toString() !== user._id.toString()) {  // Compare MongoDB IDs
    throw new Error('Not authorized')
  }
  // ... perform update
}
```

**API Route Authorization**:
```typescript
// API routes pass Clerk ID to server actions
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ threadId: string }> }) {
  const { userId } = await auth()  // Clerk ID
  const { threadId } = await params
  const body = await req.json()

  const result = await updateThread(userId, threadId, body)  // Pass Clerk ID
  // ... handle result
}
```

### Data Serialization

Actions return serialized data safe for client components:

```typescript
function serializeUser(user: any) {
  return {
    ...user,
    _id: user._id?.toString() || user._id
  };
}
```

---

## Performance Considerations

### Database Queries

- Use `.lean()` for read-only operations (faster, returns plain objects)
- Use `.select()` to limit fields returned
- Implement pagination for large datasets
- Use indexes defined in models

### Denormalization

Strategic denormalization improves read performance:
- `authorName` stored in threads/comments
- `forumName` stored in threads
- Reduces need for joins on frequent reads

### Aggregation

Rating calculations could be optimized using MongoDB aggregation pipeline instead of fetching all ratings.

---

## Security Considerations

### Authentication

All actions verify `clerkId` before operations:
```typescript
if (!clerkId) throw new Error('Unauthorized');
```

### Authorization

Owner-only operations verify ownership before allowing modifications.

### Input Validation

- Mongoose schema validation
- Additional validation in action logic
- Sanitization of user input

### Unique Constraints

Database-level unique constraints prevent:
- Duplicate votes
- Duplicate ratings
- Duplicate usernames/emails

---

## Future Improvements

1. **Transaction Support**: Wrap multi-operation actions in MongoDB transactions
2. **Caching**: Implement Redis caching for frequently accessed data
3. **Batch Operations**: Add bulk update/delete actions
4. **Audit Logging**: Track all user actions for security/compliance
5. **Rate Limiting**: Implement action-level rate limiting
6. **Optimistic Locking**: Use version numbers to prevent update conflicts
