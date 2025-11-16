# Database Architecture Documentation

## Overview

This document describes the MongoDB database schema used in the ModConnect application. The application uses **Mongoose** as the ODM (Object-Document Mapping) library.

**Database Connection**: Configured in [src/lib/database.ts](../src/lib/database.ts)

## Collections & Models

### 1. User Model
**File**: [src/models/user.models.ts](../src/models/user.models.ts)

Stores user account information, preferences, and relationships.

#### Schema Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `clerkId` | String | Yes | Unique identifier from Clerk authentication (unique) |
| `email` | String | Yes | User's email address (unique) |
| `name` | String | Yes | User's display name |
| `username` | String | Yes | Unique username (3-20 chars, unique) |
| `year` | Number | No | Current year of study (1-4) |
| `major` | String | No | Academic major/program |
| `joinedCourses` | String[] | No | Array of course codes user has joined |
| `joinedProfessors` | ObjectId[] | No | Array of Professor IDs user follows |
| `savedThreads` | ObjectId[] | No | Array of Thread IDs user has saved |
| `timetableGroups` | ObjectId[] | No | Array of TimetableGroup IDs user belongs to |
| `karma` | Number | No | User's karma/reputation score (default: 0) |
| `createdAt` | Date | Auto | Timestamp of account creation |
| `updatedAt` | Date | Auto | Timestamp of last update |

#### Relationships
- **One-to-Many** with Threads (author)
- **One-to-Many** with Comments (author)
- **One-to-Many** with Ratings (author)
- **Many-to-Many** with Courses (via `joinedCourses`)
- **Many-to-Many** with Professors (via `joinedProfessors`)
- **Many-to-Many** with TimetableGroups (via `timetableGroups`)

---

### 2. Course Model
**File**: [src/models/course.models.ts](../src/models/course.models.ts)

Stores course information including indexes, schedules, and ratings.

#### Schema Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `code` | String | Yes | Unique course code (e.g., "CZ2006") |
| `name` | String | Yes | Full course name |
| `au` | Number | Yes | Academic Units |
| `year` | Number | Yes | Academic year |
| `prerequisites` | String[] | No | Array of prerequisite course codes |
| `remark` | String | No | Additional remarks/notes |
| `school` | String | Yes | School/college offering the course |
| `memberCount` | Number | No | Number of users who joined (default: 0) |
| `rating` | Object | No | Course rating aggregation |
| `indexes` | Array | No | Array of course indexes/sections |
| `createdAt` | Date | Auto | Timestamp of creation |
| `updatedAt` | Date | Auto | Timestamp of last update |

#### Nested Objects

**ICourseRating**
- `difficulty`: Number (0-5 stars)
- `workload`: Number (0-5 stars)
- `overall`: Number (0-5 stars)
- `totalRatings`: Number

**ICourseIndex**
- `indexNumber`: String (e.g., "10723")
- `classes`: Array of ICourseClass

**ICourseClass**
- `type`: String (e.g., "LEC/STUDIO", "TUT", "LAB")
- `group`: String (e.g., "SCL4", "TEL1")
- `day`: String (e.g., "THU", "TUE")
- `time`: String (e.g., "0930-1120")
- `venue`: String (e.g., "LT7", "TR+32", "ONLINE")
- `weeks`: String (e.g., "Teaching Wk1-9,11-13")

#### Indexes
- `school`: Indexed for faster filtering

---

### 3. Professor Model
**File**: [src/models/professor.models.ts](../src/models/professor.models.ts)

Stores professor information and ratings.

#### Schema Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | String | Yes | Professor's full name |
| `email` | String | Yes | Professor's email address |
| `school` | String | Yes | School/department affiliation |
| `courses` | String[] | No | Array of course codes taught |
| `memberCount` | Number | No | Number of followers (default: 0) |
| `rating` | Object | No | Professor rating aggregation |
| `createdAt` | Date | Auto | Timestamp of creation |
| `updatedAt` | Date | Auto | Timestamp of last update |

#### Nested Objects

**IProfessorRating**
- `teaching`: Number (0-5 stars)
- `helpfulness`: Number (0-5 stars)
- `overall`: Number (0-5 stars)
- `totalRatings`: Number

#### Indexes
- `name`: Indexed for searching
- `school`: Indexed for filtering

---

### 4. Thread Model
**File**: [src/models/thread.models.ts](../src/models/thread.models.ts)

Stores discussion threads posted in course or professor forums.

#### Schema Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `title` | String | Yes | Thread title |
| `content` | String | Yes | Thread content/body |
| `authorId` | ObjectId | Yes | Reference to User |
| `authorName` | String | Yes | Denormalized author name |
| `forumType` | String | Yes | Either "course" or "professor" |
| `forumId` | String | Yes | Course code or professor _id |
| `forumName` | String | Yes | Denormalized forum name |
| `type` | String | Yes | "discussion", "notes", "question", or "review" |
| `tags` | String[] | No | Array of tags |
| `attachments` | Array | No | Array of file attachments |
| `upvotes` | Number | No | Number of upvotes (default: 0) |
| `downvotes` | Number | No | Number of downvotes (default: 0) |
| `commentCount` | Number | No | Number of comments (default: 0) |
| `views` | Number | No | Number of views (default: 0) |
| `isModerated` | Boolean | No | Moderation flag (default: false) |
| `isHidden` | Boolean | No | Visibility flag (default: false) |
| `createdAt` | Date | Auto | Timestamp of creation |
| `updatedAt` | Date | Auto | Timestamp of last update |

#### Nested Objects

**IAttachment**
- `filename`: String
- `fileUrl`: String
- `fileType`: String (e.g., "pdf", "docx", "image")
- `fileSize`: Number

#### Indexes
- Compound: `forumType` + `forumId`
- `authorId`: For user's threads
- `createdAt`: For sorting by recency
- `upvotes`: For sorting by popularity

---

### 5. Comment Model
**File**: [src/models/comment.models.ts](../src/models/comment.models.ts)

Stores comments on threads with support for nested replies.

#### Schema Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `content` | String | Yes | Comment text |
| `authorId` | ObjectId | Yes | Reference to User |
| `authorName` | String | Yes | Denormalized author name |
| `threadId` | ObjectId | Yes | Reference to Thread |
| `parentCommentId` | ObjectId | No | Reference to parent Comment (for nested replies) |
| `upvotes` | Number | No | Number of upvotes (default: 0) |
| `downvotes` | Number | No | Number of downvotes (default: 0) |
| `isModerated` | Boolean | No | Moderation flag (default: false) |
| `isHidden` | Boolean | No | Visibility flag (default: false) |
| `createdAt` | Date | Auto | Timestamp of creation |
| `updatedAt` | Date | Auto | Timestamp of last update |

#### Indexes
- `threadId`: For fetching thread comments
- `authorId`: For user's comments
- `parentCommentId`: For nested comment structure

---

### 6. Vote Model
**File**: [src/models/vote.models.ts](../src/models/vote.models.ts)

Tracks user votes on threads and comments.

#### Schema Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `userId` | ObjectId | Yes | Reference to User |
| `targetId` | ObjectId | Yes | Reference to Thread or Comment |
| `targetType` | String | Yes | Either "thread" or "comment" |
| `voteType` | String | Yes | Either "upvote" or "downvote" |
| `createdAt` | Date | Auto | Timestamp of vote |

#### Indexes
- Compound unique: `userId` + `targetId` + `targetType` (prevents duplicate votes)

---

### 7. Rating Model
**File**: [src/models/rating.models.ts](../src/models/rating.models.ts)

Stores user ratings for courses and professors (independent).

#### Schema Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `userId` | ObjectId | Yes | Reference to User |
| `courseCode` | String | No | Course code (for course ratings) |
| `professorId` | ObjectId | No | Reference to Professor (for professor ratings) |
| `difficulty` | Number | No | Course difficulty (1-5, course-specific) |
| `workload` | Number | No | Course workload (1-5, course-specific) |
| `teaching` | Number | No | Teaching quality (1-5, professor-specific) |
| `helpfulness` | Number | No | Helpfulness (1-5, professor-specific) |
| `overall` | Number | Yes | Overall rating (1-5, required for both) |
| `review` | String | No | Optional text review |
| `semester` | String | Yes | Semester taken (e.g., "AY2024-25 Sem 1") |
| `createdAt` | Date | Auto | Timestamp of creation |
| `updatedAt` | Date | Auto | Timestamp of last update |

#### Constraints
- Either `courseCode` OR `professorId` must be provided (enforced via pre-save hook)
- Unique constraint per user per course
- Unique constraint per user per professor

#### Indexes
- Compound unique: `userId` + `courseCode` (where courseCode exists)
- Compound unique: `userId` + `professorId` (where professorId exists)
- `courseCode`: For course rating queries
- `professorId`: For professor rating queries

---

### 8. Timetable Model
**File**: [src/models/timetable.models.ts](../src/models/timetable.models.ts)

Stores individual or group timetables.

> **⚠️ Status**: Timetable functionality is **incomplete** as of now.

#### Schema Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | String | Yes | Timetable name |
| `semester` | String | Yes | Semester (e.g., "AY2024-25 Sem 1") |
| `type` | String | Yes | Either "individual" or "group" |
| `ownerId` | ObjectId | Yes | User ID for individual, Group ID for group |
| `courses` | Array | No | Array of selected courses with indexes |
| `isActive` | Boolean | No | Whether this is the active timetable (default: true) |
| `createdAt` | Date | Auto | Timestamp of creation |
| `updatedAt` | Date | Auto | Timestamp of last update |

#### Nested Objects

**ITimetableCourse**
- `courseCode`: String
- `indexNumber`: String

#### Indexes
- Compound: `ownerId` + `type`
- `semester`: For semester filtering
- `isActive`: For finding active timetable

---

### 9. TimetableGroup Model
**File**: [src/models/timetableGroup.models.ts](../src/models/timetableGroup.models.ts)

Stores group information for collaborative timetable planning.

> **⚠️ Status**: Timetable functionality is **incomplete** as of now.

#### Schema Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | String | Yes | Group name |
| `description` | String | No | Group description |
| `creatorId` | ObjectId | Yes | Reference to User who created group |
| `members` | Array | No | Array of group members |
| `semester` | String | Yes | Target semester |
| `isPrivate` | Boolean | No | Privacy setting (default: false) |
| `createdAt` | Date | Auto | Timestamp of creation |
| `updatedAt` | Date | Auto | Timestamp of last update |

#### Nested Objects

**IGroupMember**
- `userId`: ObjectId (Reference to User)
- `username`: String
- `joinedAt`: Date

#### Indexes
- `creatorId`: For creator's groups
- `members.userId`: For user's group memberships
- `semester`: For semester filtering

---

## Database Relationships Diagram

```
User
├── creates → Thread (1:N)
├── creates → Comment (1:N)
├── creates → Rating (1:N)
├── creates → Vote (1:N)
├── joins → Course (M:N via joinedCourses)
├── follows → Professor (M:N via joinedProfessors)
├── saves → Thread (M:N via savedThreads)
└── belongs to → TimetableGroup (M:N via timetableGroups)

Course
├── has → Thread (1:N)
├── has → Rating (1:N)
└── has → ICourseIndex[] (embedded)

Professor
├── has → Thread (1:N)
└── has → Rating (1:N)

Thread
├── belongs to → Course OR Professor (via forumType/forumId)
├── has → Comment (1:N)
├── has → Vote (1:N)
└── is saved by → User (M:N)

Comment
├── belongs to → Thread (N:1)
├── has → Comment (1:N, nested replies via parentCommentId)
└── has → Vote (1:N)

TimetableGroup
├── created by → User (N:1)
├── has → members (embedded)
└── has → Timetable (1:N)

Timetable
├── belongs to → User OR TimetableGroup (via type/ownerId)
└── references → Course[] (via courses.courseCode)
```

---

## Connection Management

The database connection is managed in [src/lib/database.ts](../src/lib/database.ts) using a singleton pattern with connection caching to prevent connection exhaustion during development hot-reloads.

**Key Features**:
- Connection caching via global variable
- Automatic reconnection handling
- Environment variable validation (`MONGODB_URI`)
- Buffer commands disabled for better error handling

---

## Timestamps

All models use Mongoose's built-in `timestamps` option:
- `createdAt`: Automatically set on document creation
- `updatedAt`: Automatically updated on document modification

---

## Data Denormalization

The schema uses strategic denormalization for performance:
- `authorName` stored in Threads and Comments
- `forumName` stored in Threads
- `threadTitle` included when fetching comments for user profile

This reduces the need for joins and improves read performance.

---

## Future Considerations

### Timetable Feature (⚠️ Incomplete)
The timetable models are defined but the feature is not fully implemented:
- Course conflict detection logic exists
- Group timetable collaboration needs UI implementation
- Timetable visualization pending

### Potential Enhancements
- Add full-text search indexes for better search performance
- Consider implementing moderation workflow (isModerated flag exists but unused)
- Add analytics/metrics collection for popular courses/professors
- Implement soft deletes instead of hard deletes for audit trail
