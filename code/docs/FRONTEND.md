# Frontend Architecture Documentation

## Overview

ModConnect is a **Next.js 15** application using the **App Router** architecture with **TypeScript** and **React 19**. The frontend is built with modern React patterns including Server Components, Client Components, and Server Actions.

**Key Technologies**:
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4
- **UI Components**: Radix UI + shadcn/ui
- **Authentication**: Clerk
- **Forms**: React Hook Form + Zod
- **State Management**: React hooks (useState, useEffect)
- **Animations**: Motion (Framer Motion)

---

## Table of Contents

1. [Project Structure](#project-structure)
2. [Routing & Pages](#routing--pages)
3. [Components](#components)
4. [Authentication Flow](#authentication-flow)
5. [Styling System](#styling-system)
6. [Data Fetching](#data-fetching)
7. [State Management](#state-management)
8. [Form Handling](#form-handling)

---

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (root)/            # Root layout group
│   │   ├── layout.tsx     # Main layout with sidebar
│   │   └── page.tsx       # Landing page
│   ├── api/               # API routes (see API.md)
│   ├── forum/             # Forum pages
│   │   ├── layout.tsx     # Forum layout
│   │   ├── page.tsx       # Forum home (redirects to /courses)
│   │   ├── courses/       # Course forum pages
│   │   │   ├── page.tsx   # Course list
│   │   │   └── [courseCode]/
│   │   │       ├── page.tsx           # Course forum
│   │   │       └── threads/
│   │   │           └── [threadId]/
│   │   │               └── page.tsx   # Thread detail
│   │   └── professors/    # Professor forum pages
│   │       ├── page.tsx   # Professor list
│   │       └── [professorId]/
│   │           ├── page.tsx           # Professor forum
│   │           └── threads/
│   │               └── [threadId]/
│   │                   └── page.tsx   # Thread detail
│   ├── onboarding/        # Onboarding flow
│   │   ├── layout.tsx     # Onboarding layout
│   │   ├── page.tsx       # Onboarding form
│   │   └── _actions.ts    # Server actions
│   ├── profile/           # User profile pages
│   │   ├── layout.tsx     # Profile layout with tabs
│   │   ├── page.tsx       # Profile overview
│   │   ├── threads/       # User's threads
│   │   ├── comments/      # User's comments
│   │   ├── saved/         # Saved threads
│   │   └── upvoted/      # Upvoted content
│   ├── sign-in/           # Clerk sign-in pages
│   └── sign-up/           # Clerk sign-up pages
├── components/            # React components
│   ├── forum/             # Forum-specific components
│   ├── layout/            # Layout components
│   ├── profile/           # Profile components
│   ├── ui/                # shadcn/ui base components
│   ├── NavBar.tsx         # Navigation bar
│   ├── clerk-provider.tsx # Clerk wrapper
│   ├── theme-provider.tsx # Theme provider
│   └── theme-toggle.tsx   # Dark mode toggle
├── lib/                   # Utilities and actions
│   ├── actions/           # Server actions (see ACTIONS.md)
│   ├── database.ts        # DB connection
│   └── utils.ts           # Utility functions
├── models/                # Mongoose models (see DATABASE.md)
├── middleware.ts          # Auth middleware
└── types/                 # TypeScript types
    └── globals.d.ts
```

---

## Routing & Pages

### Route Groups

#### `(root)` Group
Main application layout with sidebar and navigation.

**Layout**: [src/app/(root)/layout.tsx](../src/app/(root)/layout.tsx)
- Sidebar navigation
- Theme provider
- Responsive design

---

### Main Routes

#### `/` - Landing Page
**File**: [src/app/(root)/page.tsx](../src/app/(root)/page.tsx)

Landing page for the application.

---

#### `/forum` - Forum Home
**File**: [src/app/forum/page.tsx](../src/app/forum/page.tsx)

Redirects to `/forum/courses` (main forum entry point).

---

#### `/forum/courses` - Course List
**File**: [src/app/forum/courses/page.tsx](../src/app/forum/courses/page.tsx)

**Features**:
- Search courses by code or name
- Filter by school and year
- Display course ratings and member counts
- Responsive card layout

**State Management**:
```typescript
const [courses, setCourses] = useState<Course[]>([])
const [filteredCourses, setFilteredCourses] = useState<Course[]>([])
const [searchQuery, setSearchQuery] = useState("")
const [selectedSchool, setSelectedSchool] = useState("all")
const [selectedYear, setSelectedYear] = useState("all")
```

**Data Flow**:
1. Fetch courses from `/api/forum/courses` on mount
2. Apply client-side filtering based on search/filters
3. Navigate to course forum on click

---

#### `/forum/courses/[courseCode]` - Course Forum
**File**: [src/app/forum/courses/[courseCode]/page.tsx](../src/app/forum/courses/[courseCode]/page.tsx)

**Features**:
- Course details display (code, name, AUs, ratings)
- Join/leave course functionality
- Rate course dialog
- Create thread dialog
- Thread list with voting and saving

**Key Functions**:
```typescript
handleJoinCourse()        // Join course forum
handleLeaveCourse()       // Leave course forum
handleCreateThread()      // Create new thread
handleVoteThread()        // Vote on thread
handleSaveThread()        // Bookmark thread
handleRatingSubmitted()   // Refresh after rating
```

**Authorization**:
- Must join course to view threads and create content

---

#### `/forum/courses/[courseCode]/threads/[threadId]` - Thread Detail
**File**: [src/app/forum/courses/[courseCode]/threads/[threadId]/page.tsx](../src/app/forum/courses/[courseCode]/threads/[threadId]/page.tsx)

**Features**:
- Full thread content display with metadata
- Comment section with nested replies
- Voting on thread and comments
- Save/bookmark functionality with BookmarkCheck icon toggle
- Share button (copies URL to clipboard)
- Edit/delete thread (for authors only)
- Edit/delete comments (for comment authors)
- View count increment
- Toast notifications for all actions

**UI Layout**:
- Vote buttons (vertical, left side)
- Thread content (center)
- Action buttons (right side):
  - 🔖 **Save button** - Standalone, toggles between Bookmark/BookmarkCheck icon
  - 🔗 **Share button** - Standalone, copies URL with toast notification
  - ⋮ **3-dot menu** - Only visible for thread authors, contains Edit & Delete

**Authorization**:
```typescript
const { mongoId } = useUser()
const isAuthor = mongoId === thread.authorId
```

**Key Functions**:
```typescript
handleVoteThread()       // Vote on thread
handleSaveThread()       // Bookmark/unbookmark thread
handleShareThread()      // Copy URL to clipboard
handleEditThread()       // Open edit dialog
handleSaveEdit()         // Save thread edits
handleDeleteThread()     // Delete thread with confirmation
handleCreateComment()    // Post new comment
handleEditComment()      // Update comment
handleDeleteComment()    // Delete comment
```

**Edit Dialog**:
- Modal with title and content inputs
- Validation
- Optimistic UI updates
- Toast notifications on success/error

**Comments**:
- Nested comment threads
- Vote buttons for each comment
- Edit/delete dropdown menu for comment authors
- Reply functionality

---

#### `/forum/professors` - Professor List
Similar to course list but for professors.

---

#### `/forum/professors/[professorId]` - Professor Forum
Similar to course forum but with follow/unfollow instead of join/leave.

---

#### `/onboarding` - Onboarding Flow
**File**: [src/app/onboarding/page.tsx](../src/app/onboarding/page.tsx)

**Purpose**: Collect user information for new accounts

**Form Fields**:
- Name (required)
- Year (1-4, required)
- Major (required)

**Flow**:
1. User signs up via Clerk
2. Middleware redirects to `/onboarding` if not completed
3. Form submission calls `completeOnboarding` server action
4. Updates Clerk metadata: `onboardingComplete: true`
5. Redirects to main application

**Server Action**: [src/app/onboarding/_actions.ts](../src/app/onboarding/_actions.ts)

---

#### `/profile` - User Profile
**File**: [src/app/profile/page.tsx](../src/app/profile/page.tsx)

**Layout**: Tab-based navigation

**Tabs**:
- **Overview**: User stats and recent activity
- **Threads**: User's created threads
- **Comments**: User's comments with thread context
- **Saved**: Bookmarked threads
- **Upvotes**: Upvoted content

---

#### `/sign-in` & `/sign-up` - Authentication
Clerk-managed authentication pages.

**Customization**: Custom layouts with branding

---

## Components

### Forum Components
**Location**: [src/components/forum/](../src/components/forum/)

#### `ThreadCard.tsx`
Displays thread preview in list view.

**Props**:
```typescript
{
  thread: IThread,
  userVote?: "upvote" | "downvote" | null,
  onVote?: (voteType) => Promise<void>,
  onSave?: () => void,
  isSaved?: boolean,
  isAuthor?: boolean,
  onEdit?: () => void,
  onDelete?: () => void,
  currentUserId?: string
}
```

**Features**:
- Thread type badge (discussion, notes, question, review)
- Vote buttons (vertical layout)
- Metadata (author, timestamp, views, comments)
- Content truncation
- BookmarkCheck/Bookmark icon toggle for saved state
- Share button with toast notification
- 3-dot dropdown menu:
  - Always visible
  - Shows "Save", "Share" for all users
  - Shows "Edit" and "Delete" only for thread authors
  - Separator between common and author actions

**UI Components**:
- Uses shadcn/ui `DropdownMenu`
- Lucide React icons: `Bookmark`, `BookmarkCheck`, `Share2`, `MoreHorizontal`, `Edit2`, `Trash2`
- Toast notifications via Sonner

**Authorization**:
- Edit/Delete only visible when `currentUserId === thread.authorId`

---

#### `ThreadList.tsx`
Renders list of threads with filtering tabs.

**Props**:
```typescript
{
  threads: IThread[],
  onVote: (threadId, voteType) => void,
  onSaveThread: (threadId) => void,
  savedThreadIds: string[],
  userVotes: Record<string, "upvote" | "downvote">
}
```

**Features**:
- Tab filtering by thread type
- Sort by recent or popular
- Empty state handling

---

#### `VoteButtons.tsx`
Reusable voting component for threads and comments.

**Props**:
```typescript
{
  targetId: string,
  targetType: "thread" | "comment",
  initialUpvotes: number,
  initialDownvotes: number,
  userVote?: "upvote" | "downvote" | null,
  onVote?: (voteType) => Promise<void>,
  vertical?: boolean
}
```

**Features**:
- Optimistic UI updates
- Toggle vote behavior
- Vote count display
- Horizontal/vertical layout

---

#### `CommentCard.tsx`
Displays individual comment with nested replies.

**Props**:
```typescript
{
  comment: IComment,
  currentUserId?: string,
  userVote?: "upvote" | "downvote",
  onVote?: (commentId, voteType) => void,
  onReply?: (parentId) => void,
  onEdit?: (commentId, content) => void,
  onDelete?: (commentId) => void,
  depth?: number
}
```

**Features**:
- Nested comment structure with depth limiting
- Reply button for all users
- Voting buttons
- 3-dot dropdown menu for comment authors:
  - Edit action
  - Delete action (with confirmation)
  - Only visible when `currentUserId === comment.authorId`
- Toast notifications for edit/delete actions

**Edit Functionality**:
- Inline editing mode
- Textarea for content editing
- Save/Cancel buttons
- Optimistic UI updates

**UI Components**:
- Uses shadcn/ui `DropdownMenu`
- Lucide React icons: `Edit2`, `Trash2`, `MoreHorizontal`
- Vote buttons component

**Authorization**:
- Edit/Delete only visible for comment author
- Uses MongoDB ID comparison: `currentUserId === comment.authorId`

---

#### `CommentSection.tsx`
Full comment thread with reply form.

**Features**:
- Comment tree rendering
- Reply functionality
- Sort by date

---

#### `CreateThreadDialog.tsx`
Modal dialog for creating threads.

**Form Fields**:
- Title (required)
- Content (textarea, required)
- Type (select: discussion, notes, question, review)
- Tags (comma-separated, optional)

**Validation**: Client-side validation with error messages

---

#### `RateCourseDialog.tsx`
Modal dialog for rating courses.

**Form Fields**:
- Difficulty (1-5 stars)
- Workload (1-5 stars)
- Overall (1-5 stars, required)
- Review (textarea, optional)
- Semester (select, required)

---

#### `RateProfessorDialog.tsx`
Modal dialog for rating professors.

**Form Fields**:
- Teaching (1-5 stars)
- Helpfulness (1-5 stars)
- Overall (1-5 stars, required)
- Review (textarea, optional)
- Semester (select, required)

---

#### `ForumTabs.tsx`
Tab navigation for filtering forum content.

**Features**:
- Active tab highlighting
- Type-based filtering (discussion, notes, question, review)
- "All" tab for unfiltered view

---

### Layout Components
**Location**: [src/components/layout/](../src/components/layout/)

#### `Header.tsx`
Top navigation bar.

**Features**:
- Logo and branding
- User authentication status
- Profile menu (when signed in)
- Theme toggle

---

#### `Sidebar.tsx`
Side navigation menu.

**Links**:
- Home
- Forum (courses, professors)
- Profile
- Settings (future)

**Features**:
- Active route highlighting
- Responsive (collapses on mobile)

---

### Profile Components
**Location**: [src/components/profile/](../src/components/profile/)

#### `ProfileHeader.tsx`
User profile header with avatar and stats.

**Displays**:
- User avatar (from Clerk)
- Name and username
- Karma score
- Member since date

---

#### `ProfileTabs.tsx`
Tab navigation for profile sections.

---

### UI Components
**Location**: [src/components/ui/](../src/components/ui/)

Pre-built components from **shadcn/ui** (Radix UI primitives):
- `Avatar`, `Badge`, `Button`
- `Card`, `Dialog`, `Dropdown Menu`
- `Form`, `Input`, `Label`
- `Select`, `Separator`, `Sheet`
- `Skeleton`, `Switch`, `Textarea`
- `Sonner` (Toast notifications)

All components are fully customizable and follow design system tokens.

---

#### Toast Notifications

**Library**: Sonner (via shadcn/ui)

**Setup**:
- Toaster component added to root layout
- Position: top-center
- Rich colors enabled

**Usage**:
```typescript
import { toast } from "sonner"

// Success toast
toast.success("Thread created!")

// Error toast
toast.error("Failed to save thread")

// Info toast
toast("Link copied to clipboard!")
```

**Use Cases**:
- Thread/comment creation success
- Edit/delete confirmations
- Save/unsave actions
- Share URL to clipboard
- Error messages
- Loading states (future)

**Implementation**: [src/app/(root)/layout.tsx](../src/app/(root)/layout.tsx)
```tsx
<Toaster position="top-center" richColors />
```

---

### Utility Components

#### `NavBar.tsx`
**File**: [src/components/NavBar.tsx](../src/components/NavBar.tsx)

Main navigation bar component.

**Features**:
- Logo with link to home
- Sign In/Sign Up buttons (when signed out)
- User button (when signed in)
- Responsive layout

---

#### `theme-provider.tsx`
**File**: [src/components/theme-provider.tsx](../src/components/theme-provider.tsx)

Provides theme context for dark mode support.

**Provider**: `next-themes`

---

#### `theme-toggle.tsx`
**File**: [src/components/theme-toggle.tsx](../src/components/theme-toggle.tsx)

Toggle between light/dark/system themes.

---

#### `clerk-provider.tsx`
**File**: [src/components/clerk-provider.tsx](../src/components/clerk-provider.tsx)

Wraps app with Clerk authentication provider.

---

## Authentication Flow

### Middleware Protection
**File**: [src/middleware.ts](../src/middleware.ts)

**Logic**:
1. Check if user is authenticated (via Clerk)
2. If not authenticated and route is protected → Redirect to sign-in
3. If authenticated but onboarding not complete → Redirect to onboarding
4. Otherwise, allow access

**Public Routes**:
- `/`, `/forum` (view-only)
- `/sign-in`, `/sign-up`
- `/api/webhooks`

**Protected Routes**: All other routes require authentication

---

### Onboarding Gate
**Middleware Check**:
```typescript
if (userId && !sessionClaims?.metadata?.onboardingComplete) {
  return NextResponse.redirect(new URL('/onboarding', req.url))
}
```

Users cannot access the app until onboarding is completed.

---

### User Sync
**File**: [src/lib/actions/user-sync.actions.ts](../src/lib/actions/user-sync.actions.ts)

Ensures Clerk users are synced to MongoDB:
1. On sign-in, check if user exists in DB
2. If not, create user record with Clerk data
3. If exists, update email/username (preserve other data)
4. Return `needsOnboarding` flag

---

## Styling System

### Tailwind CSS 4
**Config**: [tailwind.config.ts](../tailwind.config.ts)

**Design Tokens**:
- Colors: `primary`, `secondary`, `accent`, `muted`, `destructive`
- Spacing: Standard Tailwind scale
- Typography: Custom font sizes
- Borders: `border-radius` tokens
- Shadows: Custom shadow utilities

---

### CSS Variables
**File**: [src/app/globals.css](../src/app/globals.css)

Theme colors defined as CSS custom properties:
```css
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 221.2 83.2% 53.3%;
  /* ... */
}

.dark {
  --background: 222.2 84% 4.9%;
  --foreground: 210 40% 98%;
  /* ... */
}
```

---

### Component Styling Patterns

**Utility-First Approach**:
```tsx
<Card className="hover:shadow-md transition-shadow">
  <CardContent className="p-4">
    <h3 className="font-semibold text-foreground mb-2">
      Title
    </h3>
  </CardContent>
</Card>
```

**Conditional Styling**:
```tsx
<Badge className={
  type === 'discussion' ? "bg-primary/10 text-primary" :
  type === 'notes' ? "bg-secondary/10" :
  "bg-muted"
}>
  {type}
</Badge>
```

---

## Data Fetching

### Client-Side Fetching
Most pages use **client-side fetching** with `useEffect`:

```typescript
useEffect(() => {
  const fetchData = async () => {
    try {
      const response = await fetch('/api/forum/courses')
      const data = await response.json()
      setCourses(data.courses)
    } catch (error) {
      console.error(error)
    }
  }
  fetchData()
}, [])
```

**Pattern**:
1. Set loading state
2. Fetch from API route
3. Update local state
4. Handle errors

---

### Server Actions
Form submissions use **Next.js Server Actions**:

```typescript
// In component
const handleSubmit = async (formData: FormData) => {
  const result = await completeOnboarding(formData)
  if (result.success) {
    router.push('/forum')
  }
}

// Server action (lib/actions/onboarding.actions.ts)
'use server'
export async function completeOnboarding(formData: FormData) {
  // Server-side logic
}
```

**Benefits**:
- No API route needed
- Type-safe
- Automatic revalidation
- Security (server-only code)

---

### Loading States
All data fetching includes loading indicators:

```tsx
{loading ? (
  <div className="animate-pulse">
    <div className="bg-gray-200 rounded-lg h-32"></div>
  </div>
) : (
  <CourseCard course={course} />
)}
```

---

### Error Handling
Errors are caught and displayed to users:

```tsx
try {
  await handleAction()
  toast.success("Success!")
} catch (error) {
  toast.error("Something went wrong")
  console.error(error)
}
```

---

## State Management

### Global Context - UserContext

**File**: [src/contexts/UserContext.tsx](../src/contexts/UserContext.tsx)

Provides authenticated user's MongoDB data globally throughout the app.

**Purpose**:
- Solves the Clerk ID vs MongoDB ID mismatch problem
- Provides MongoDB `_id` (`mongoId`) for authorization checks
- Fetches user data once on mount and shares across all components

**Context Interface**:
```typescript
interface UserContextType {
  user: UserData | null
  mongoId: string | null
  loading: boolean
}

interface UserData {
  _id: string
  clerkId: string
  email: string
  name: string
  username: string
}
```

**Usage**:
```typescript
import { useUser } from '@/contexts/UserContext'

function MyComponent() {
  const { mongoId, user, loading } = useUser()

  // Use mongoId for authorization checks
  const isAuthor = mongoId === thread.authorId

  return (
    <div>
      {loading ? 'Loading...' : user?.name}
    </div>
  )
}
```

**Provider Setup**: Wraps entire app in [src/app/(root)/layout.tsx](../src/app/(root)/layout.tsx)

**Implementation**:
1. Fetches `/api/user/me` on mount
2. Stores MongoDB user data in context
3. Provides `mongoId` extracted from user data
4. Updates when Clerk authentication state changes

**Why This Exists**:
- Forum actions use Clerk ID for authentication
- Database stores MongoDB ObjectId for data ownership
- Without this, `userId === thread.authorId` always returns false
- UserContext bridges the gap by providing the MongoDB ID

---

### Local Component State
Primary state management via **React hooks**:

```typescript
const [data, setData] = useState<Type[]>([])
const [loading, setLoading] = useState(true)
const [error, setError] = useState<string | null>(null)
```

---

### URL State
Some state is stored in URL parameters:

```typescript
const params = useParams()
const courseCode = params.courseCode as string

const searchParams = useSearchParams()
const page = searchParams.get('page') || '1'
```

---

### Form State
Forms use **React Hook Form**:

```typescript
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const formSchema = z.object({
  title: z.string().min(3),
  content: z.string().min(10)
})

const form = useForm({
  resolver: zodResolver(formSchema)
})
```

---

### Optimistic Updates
Voting uses optimistic UI updates:

```typescript
const handleVote = async (voteType: "upvote" | "downvote") => {
  // Update UI immediately
  setUpvotes(prev => voteType === "upvote" ? prev + 1 : prev)

  try {
    // Sync with server
    await fetch('/api/forum/vote', { method: 'POST', body: ... })
  } catch {
    // Revert on error
    setUpvotes(prev => prev - 1)
  }
}
```

---

## Form Handling

### React Hook Form + Zod
All forms use this pattern:

```typescript
// 1. Define schema
const schema = z.object({
  title: z.string().min(3).max(100),
  content: z.string().min(10)
})

// 2. Create form
const form = useForm<z.infer<typeof schema>>({
  resolver: zodResolver(schema),
  defaultValues: { title: "", content: "" }
})

// 3. Submit handler
const onSubmit = async (values: z.infer<typeof schema>) => {
  const result = await createThread(values)
  if (result.success) {
    toast.success("Thread created!")
    router.push(`/forum/threads/${result.data._id}`)
  }
}

// 4. Render with validation
<Form {...form}>
  <form onSubmit={form.handleSubmit(onSubmit)}>
    <FormField name="title" render={({ field }) => (
      <FormItem>
        <FormLabel>Title</FormLabel>
        <FormControl>
          <Input {...field} />
        </FormControl>
        <FormMessage />
      </FormItem>
    )} />
  </form>
</Form>
```

---

### Form Patterns

**Server Actions with FormData**:
```typescript
// Client component
<form action={completeOnboarding}>
  <input name="name" required />
  <input name="year" type="number" required />
  <button type="submit">Submit</button>
</form>

// Server action
'use server'
export async function completeOnboarding(formData: FormData) {
  const name = formData.get('name') as string
  const year = parseInt(formData.get('year') as string)
  // ...
}
```

---

## Performance Optimizations

### Code Splitting
- Automatic route-based code splitting via Next.js
- Dynamic imports for heavy components (if needed)

### Image Optimization
Using Next.js `<Image>` component for optimized images

### Caching
- API routes could implement caching (not yet implemented)
- Static generation for public pages (future enhancement)

### Lazy Loading
- Components render on-demand
- Images load lazily by default

---

## Accessibility

### Semantic HTML
Components use proper HTML semantics:
- `<nav>`, `<main>`, `<article>`, `<section>`
- Proper heading hierarchy

### ARIA Labels
Interactive elements include ARIA attributes:
```tsx
<Button aria-label="Upvote thread">
  <ChevronUp />
</Button>
```

### Keyboard Navigation
All interactive elements are keyboard accessible via Radix UI primitives.

### Focus Management
Modal dialogs trap focus and restore on close.

---

## Responsive Design

### Mobile-First Approach
All components are mobile-friendly:
```tsx
<div className="flex flex-col sm:flex-row gap-4">
  {/* Stacks on mobile, row on desktop */}
</div>
```

### Breakpoints
Standard Tailwind breakpoints:
- `sm`: 640px
- `md`: 768px
- `lg`: 1024px
- `xl`: 1280px

---

## Future Enhancements

### Frontend Improvements
1. **Real-time Updates**: WebSocket for live comments/votes
2. **Infinite Scroll**: Replace pagination with infinite scroll
3. **Rich Text Editor**: Markdown or WYSIWYG editor for content
4. **File Uploads**: Attachment support for threads
5. **Notifications**: Real-time notification system
6. **Search**: Global search with autocomplete
7. **Analytics**: User activity tracking
8. **PWA**: Progressive Web App support
9. **SSR/SSG**: Server-side rendering for public pages
10. **Timetable UI**: Complete timetable visualization and planning

### Performance
- Implement SWR or React Query for better caching
- Add request deduplication
- Optimize bundle size with tree-shaking
- Implement service worker for offline support

### UX Improvements
- Skeleton loaders for better perceived performance
- ✅ **Toast notifications for all actions** (Implemented via Sonner)
- ✅ **Confirmation dialogs for destructive actions** (Implemented with browser confirm)
- Better error messages with recovery options
- Onboarding tooltips for new features
- Loading skeletons for better UX (partially implemented)
