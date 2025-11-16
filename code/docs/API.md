# API Routes Documentation

## Overview

This document describes all REST API endpoints in the ModConnect application. All API routes are built using **Next.js App Router API Routes** located in `src/app/api/`.

**Base URL**: `/api`

All endpoints require authentication unless specified otherwise. Authentication is handled via **Clerk** middleware.

---

## Table of Contents

1. [Forum - Courses](#forum---courses)
2. [Forum - Professors](#forum---professors)
3. [Forum - Threads](#forum---threads)
4. [Forum - Comments](#forum---comments)
5. [Forum - Voting](#forum---voting)
6. [User Profile](#user-profile)

---

## Forum - Courses

### GET /api/forum/courses

Fetch all courses with optional filtering.

**File**: [src/app/api/forum/courses/route.ts](../src/app/api/forum/courses/route.ts)

**Query Parameters**:
| Parameter | Type | Description |
|-----------|------|-------------|
| `search` | string | Search by course code or name |
| `school` | string | Filter by school |
| `page` | number | Page number (default: 1) |
| `limit` | number | Results per page (default: 50) |

**Response**:
```json
{
  "courses": [
    {
      "code": "CZ2006",
      "name": "Software Engineering",
      "au": 3,
      "year": 2024,
      "prerequisites": ["CZ1007"],
      "school": "SCSE",
      "rating": {
        "difficulty": 3.5,
        "workload": 4.0,
        "overall": 4.2,
        "totalRatings": 45
      },
      "memberCount": 120
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 200,
    "pages": 4
  }
}
```

---

### GET /api/forum/courses/[courseCode]

Get detailed information about a specific course.

**File**: [src/app/api/forum/courses/[courseCode]/route.ts](../src/app/api/forum/courses/[courseCode]/route.ts)

**Path Parameters**:
- `courseCode`: Course code (e.g., "CZ2006")

**Response**:
```json
{
  "code": "CZ2006",
  "name": "Software Engineering",
  "au": 3,
  "year": 2024,
  "prerequisites": ["CZ1007"],
  "remark": "Project-based course",
  "school": "SCSE",
  "memberCount": 120,
  "rating": {
    "difficulty": 3.5,
    "workload": 4.0,
    "overall": 4.2,
    "totalRatings": 45
  },
  "indexes": [
    {
      "indexNumber": "10723",
      "classes": [
        {
          "type": "LEC/STUDIO",
          "group": "TEL1",
          "day": "THU",
          "time": "0930-1120",
          "venue": "LT7",
          "weeks": "Teaching Wk1-9,11-13"
        }
      ]
    }
  ]
}
```

---

### POST /api/forum/courses/[courseCode]/join

Join a course forum.

**File**: [src/app/api/forum/courses/[courseCode]/join/route.ts](../src/app/api/forum/courses/[courseCode]/join/route.ts)

**Authentication**: Required

**Path Parameters**:
- `courseCode`: Course code

**Response**:
```json
{
  "success": true
}
```

---

### DELETE /api/forum/courses/[courseCode]/join

Leave a course forum.

**Authentication**: Required

**Response**:
```json
{
  "success": true
}
```

---

### POST /api/forum/courses/[courseCode]/rate

Rate a course.

**File**: [src/app/api/forum/courses/[courseCode]/rate/route.ts](../src/app/api/forum/courses/[courseCode]/rate/route.ts)

**Authentication**: Required

**Request Body**:
```json
{
  "difficulty": 3,
  "workload": 4,
  "overall": 4,
  "review": "Great course with challenging projects",
  "semester": "AY2024-25 Sem 1"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "userId": "...",
    "courseCode": "CZ2006",
    "difficulty": 3,
    "workload": 4,
    "overall": 4,
    "review": "Great course with challenging projects",
    "semester": "AY2024-25 Sem 1"
  }
}
```

---

## Forum - Professors

### GET /api/forum/professors

Fetch all professors with optional filtering.

**File**: [src/app/api/forum/professors/route.ts](../src/app/api/forum/professors/route.ts)

**Query Parameters**:
| Parameter | Type | Description |
|-----------|------|-------------|
| `search` | string | Search by name or courses |
| `school` | string | Filter by school |
| `page` | number | Page number (default: 1) |
| `limit` | number | Results per page (default: 50) |

**Response**:
```json
{
  "professors": [
    {
      "_id": "...",
      "name": "Dr. John Smith",
      "email": "jsmith@ntu.edu.sg",
      "school": "SCSE",
      "courses": ["CZ2006", "CZ3006"],
      "rating": {
        "teaching": 4.5,
        "helpfulness": 4.8,
        "overall": 4.6,
        "totalRatings": 32
      },
      "memberCount": 85
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 150,
    "pages": 3
  }
}
```

---

### GET /api/forum/professors/[professorId]

Get detailed information about a specific professor.

**File**: [src/app/api/forum/professors/[professorId]/route.ts](../src/app/api/forum/professors/[professorId]/route.ts)

**Path Parameters**:
- `professorId`: MongoDB ObjectId

**Response**:
```json
{
  "_id": "...",
  "name": "Dr. John Smith",
  "email": "jsmith@ntu.edu.sg",
  "school": "SCSE",
  "courses": ["CZ2006", "CZ3006"],
  "rating": {
    "teaching": 4.5,
    "helpfulness": 4.8,
    "overall": 4.6,
    "totalRatings": 32
  },
  "memberCount": 85
}
```

---

### POST /api/forum/professors/[professorId]/follow

Follow a professor.

**File**: [src/app/api/forum/professors/[professorId]/follow/route.ts](../src/app/api/forum/professors/[professorId]/follow/route.ts)

**Authentication**: Required

**Response**:
```json
{
  "success": true
}
```

---

### DELETE /api/forum/professors/[professorId]/follow

Unfollow a professor.

**Authentication**: Required

**Response**:
```json
{
  "success": true
}
```

---

### POST /api/forum/professors/[professorId]/rate

Rate a professor.

**File**: [src/app/api/forum/professors/[professorId]/rate/route.ts](../src/app/api/forum/professors/[professorId]/rate/route.ts)

**Authentication**: Required

**Request Body**:
```json
{
  "teaching": 5,
  "helpfulness": 4,
  "overall": 5,
  "review": "Excellent professor, very helpful",
  "semester": "AY2024-25 Sem 1"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "userId": "...",
    "professorId": "...",
    "teaching": 5,
    "helpfulness": 4,
    "overall": 5,
    "review": "Excellent professor, very helpful",
    "semester": "AY2024-25 Sem 1"
  }
}
```

---

## Forum - Threads

### GET /api/forum/threads

Fetch threads with optional filtering.

**File**: [src/app/api/forum/threads/route.ts](../src/app/api/forum/threads/route.ts)

**Query Parameters**:
| Parameter | Type | Description |
|-----------|------|-------------|
| `forumType` | string | "course" or "professor" |
| `forumId` | string | Course code or professor ID |
| `type` | string | "discussion", "notes", "question", or "review" |
| `sortBy` | string | "recent" or "popular" (default: "recent") |
| `page` | number | Page number (default: 1) |
| `limit` | number | Results per page (default: 20) |

**Response**:
```json
{
  "threads": [
    {
      "_id": "...",
      "title": "Project 2 Discussion",
      "content": "Anyone want to form a study group?",
      "authorId": "...",
      "authorName": "John Doe",
      "forumType": "course",
      "forumId": "CZ2006",
      "forumName": "Software Engineering",
      "type": "discussion",
      "tags": ["project", "group"],
      "upvotes": 15,
      "downvotes": 2,
      "commentCount": 8,
      "views": 120,
      "createdAt": "2024-10-01T12:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 50,
    "pages": 3
  }
}
```

---

### POST /api/forum/threads

Create a new thread.

**Authentication**: Required

**Request Body**:
```json
{
  "title": "Project 2 Discussion",
  "content": "Anyone want to form a study group?",
  "forumType": "course",
  "forumId": "CZ2006",
  "type": "discussion",
  "tags": ["project", "group"],
  "attachments": []
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "title": "Project 2 Discussion",
    "content": "Anyone want to form a study group?",
    "authorId": "...",
    "authorName": "John Doe",
    "forumType": "course",
    "forumId": "CZ2006",
    "forumName": "Software Engineering",
    "type": "discussion",
    "tags": ["project", "group"],
    "upvotes": 0,
    "downvotes": 0,
    "commentCount": 0,
    "views": 0,
    "createdAt": "2024-10-01T12:00:00Z"
  }
}
```

---

### GET /api/forum/threads/[threadId]

Get a specific thread by ID.

**File**: [src/app/api/forum/threads/[threadId]/route.ts](../src/app/api/forum/threads/[threadId]/route.ts)

**Path Parameters**:
- `threadId`: MongoDB ObjectId

**Response**: Same as single thread object above

---

### PATCH /api/forum/threads/[threadId]

Update a thread (author only).

**Authentication**: Required (must be author)

**Request Body**:
```json
{
  "title": "Updated Title",
  "content": "Updated content",
  "tags": ["new", "tags"]
}
```

**Response**:
```json
{
  "success": true,
  "data": { /* updated thread */ }
}
```

---

### DELETE /api/forum/threads/[threadId]

Delete a thread (author only).

**Authentication**: Required (must be author)

**Response**:
```json
{
  "success": true
}
```

---

### POST /api/forum/threads/[threadId]/save

Save/bookmark a thread.

**File**: [src/app/api/forum/threads/[threadId]/save/route.ts](../src/app/api/forum/threads/[threadId]/save/route.ts)

**Authentication**: Required

**Response**:
```json
{
  "success": true
}
```

---

### DELETE /api/forum/threads/[threadId]/save

Unsave/unbookmark a thread.

**Authentication**: Required

**Response**:
```json
{
  "success": true
}
```

---

## Forum - Comments

### GET /api/forum/threads/[threadId]/comments

Get all comments for a thread.

**File**: [src/app/api/forum/threads/[threadId]/comments/route.ts](../src/app/api/forum/threads/[threadId]/comments/route.ts)

**Path Parameters**:
- `threadId`: MongoDB ObjectId

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "_id": "...",
      "content": "Great idea! I'm interested",
      "authorId": "...",
      "authorName": "Jane Smith",
      "threadId": "...",
      "parentCommentId": null,
      "upvotes": 5,
      "downvotes": 0,
      "createdAt": "2024-10-01T13:00:00Z"
    },
    {
      "_id": "...",
      "content": "Me too!",
      "authorId": "...",
      "authorName": "Bob Johnson",
      "threadId": "...",
      "parentCommentId": "...", // Reply to first comment
      "upvotes": 2,
      "downvotes": 0,
      "createdAt": "2024-10-01T14:00:00Z"
    }
  ]
}
```

---

### POST /api/forum/threads/[threadId]/comments

Create a new comment on a thread.

**Authentication**: Required

**Request Body**:
```json
{
  "content": "Great idea! I'm interested",
  "parentCommentId": null // Optional: for nested replies
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "content": "Great idea! I'm interested",
    "authorId": "...",
    "authorName": "Jane Smith",
    "threadId": "...",
    "parentCommentId": null,
    "upvotes": 0,
    "downvotes": 0,
    "createdAt": "2024-10-01T13:00:00Z"
  }
}
```

---

### PATCH /api/forum/comments/[commentId]

Update a comment (author only).

**File**: [src/app/api/forum/comments/[commentId]/route.ts](../src/app/api/forum/comments/[commentId]/route.ts)

**Authentication**: Required (must be author)

**Path Parameters**:
- `commentId`: MongoDB ObjectId

**Request Body**:
```json
{
  "content": "Updated comment text"
}
```

**Response**:
```json
{
  "success": true,
  "data": { /* updated comment */ }
}
```

---

### DELETE /api/forum/comments/[commentId]

Delete a comment (author only).

**Authentication**: Required (must be author)

**Response**:
```json
{
  "success": true
}
```

---

## Forum - Voting

### POST /api/forum/vote

Vote on a thread or comment.

**File**: [src/app/api/forum/vote/route.ts](../src/app/api/forum/vote/route.ts)

**Authentication**: Required

**Request Body**:
```json
{
  "targetId": "...", // Thread or Comment ObjectId
  "targetType": "thread", // or "comment"
  "voteType": "upvote" // or "downvote"
}
```

**Behavior**:
- If user hasn't voted: Create new vote
- If user voted same type: Remove vote (toggle off)
- If user voted different type: Change vote

**Response**:
```json
{
  "success": true
}
```

---

## User Profile

### GET /api/user/me

Get current authenticated user's MongoDB profile data.

**File**: [src/app/api/user/me/route.ts](../src/app/api/user/me/route.ts)

**Authentication**: Required

**Purpose**: Used by UserContext provider to fetch MongoDB user data including the MongoDB `_id` needed for authorization checks.

**Response**:
```json
{
  "_id": "...",
  "clerkId": "user_...",
  "email": "john@ntu.edu.sg",
  "name": "John Doe",
  "username": "johndoe",
  "year": 2,
  "major": "Computer Science"
}
```

**Error Responses**:
- `401`: Unauthorized (not signed in)
- `404`: User not found in database

---

### GET /api/user/forum-data

Get user's forum-related data (joined courses, followed professors, saved threads).

**File**: [src/app/api/user/forum-data/route.ts](../src/app/api/user/forum-data/route.ts)

**Authentication**: Required

**Response**:
```json
{
  "success": true,
  "data": {
    "joinedCourses": ["CZ2006", "CZ3003"],
    "joinedProfessors": ["...", "..."],
    "savedThreads": ["...", "..."]
  }
}
```

---

### GET /api/user/threads

Get current user's threads.

**File**: [src/app/api/user/threads/route.ts](../src/app/api/user/threads/route.ts)

**Authentication**: Required

**Response**:
```json
{
  "success": true,
  "data": {
    "threads": [ /* array of thread objects */ ]
  }
}
```

---

### GET /api/user/comments

Get current user's comments with thread context.

**File**: [src/app/api/user/comments/route.ts](../src/app/api/user/comments/route.ts)

**Authentication**: Required

**Response**:
```json
{
  "success": true,
  "data": {
    "comments": [
      {
        "_id": "...",
        "content": "My comment",
        "threadId": "...",
        "threadTitle": "Project 2 Discussion",
        "upvotes": 3,
        "createdAt": "..."
      }
    ]
  }
}
```

---

### GET /api/user/saved-threads

Get current user's saved/bookmarked threads.

**File**: [src/app/api/user/saved-threads/route.ts](../src/app/api/user/saved-threads/route.ts)

**Authentication**: Required

**Response**:
```json
{
  "success": true,
  "data": {
    "threads": [ /* array of saved thread objects */ ]
  }
}
```

---

### GET /api/user/upvotes

Get current user's upvoted threads and comments.

**File**: [src/app/api/user/upvotes/route.ts](../src/app/api/user/upvotes/route.ts)

**Authentication**: Required

**Response**:
```json
{
  "success": true,
  "data": {
    "upvotes": [
      {
        "_id": "...",
        "type": "thread",
        "title": "...",
        "content": "...",
        "createdAt": "..."
      },
      {
        "_id": "...",
        "type": "comment",
        "content": "...",
        "threadTitle": "...",
        "createdAt": "..."
      }
    ]
  }
}
```

---

## Error Handling

All endpoints return errors in the following format:

**Error Response**:
```json
{
  "error": "Error message here"
}
```

**Common HTTP Status Codes**:
- `200`: Success
- `400`: Bad Request (validation error)
- `401`: Unauthorized (not authenticated)
- `403`: Forbidden (not authorized for this action)
- `404`: Not Found
- `500`: Internal Server Error

---

## Authentication

All protected endpoints require authentication via **Clerk**. The authentication is handled by:
1. Clerk middleware ([src/middleware.ts](../src/middleware.ts))
2. Server actions extract `clerkId` from session
3. User is synced/fetched from database using `clerkId`

**Authentication Flow**:
```
Request → Clerk Middleware → API Route → Server Action
         ↓                                ↓
    Check Auth                     Get User from DB
         ↓                                ↓
    Return 401 if not authenticated    Execute Logic
```

---

## Rate Limiting

⚠️ **Not Implemented**: The application currently does not have rate limiting. Consider implementing:
- Per-user rate limits on voting
- Thread/comment creation rate limits
- API endpoint throttling

---

## Future Enhancements

1. **WebSocket Support**: Real-time updates for comments and votes
2. **File Upload**: Support for attachments in threads (structure exists but not implemented)
3. **Search API**: Dedicated search endpoints for threads and comments
4. **Moderation API**: Endpoints for moderators to manage content
5. **Analytics API**: Endpoints for user activity and statistics
6. **Timetable API**: Complete the timetable functionality endpoints
