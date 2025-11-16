# ModConnect - Project Documentation

## Overview

**ModConnect** is a comprehensive forum and community platform for university students, specifically designed for **Nanyang Technological University (NTU)** students. The platform enables students to discuss courses, rate professors, share notes, ask questions, and collaborate on timetables.

**Project Status**: 🚧 **In Development** (Timetable feature incomplete)

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Architecture Overview](#architecture-overview)
3. [Documentation Index](#documentation-index)
4. [Technology Stack](#technology-stack)
5. [Key Features](#key-features)
6. [Project Structure](#project-structure)
7. [Development Workflow](#development-workflow)
8. [Deployment](#deployment)
9. [Incomplete Features](#incomplete-features)

---

## Quick Start

### Prerequisites
- **Node.js** 20+
- **npm** or **pnpm**
- **MongoDB** database (local or Atlas)
- **Clerk** account for authentication

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd code

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your credentials

# Run development server
npm run dev
```

### Environment Variables

Create a `.env.local` file with:

```env
# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/forum
NEXT_PUBLIC_CLERK_SIGN_UP_FORCE_REDIRECT_URL=/onboarding

# MongoDB
MONGODB_URI=mongodb://localhost:27017/modconnect
# or MongoDB Atlas: mongodb+srv://user:pass@cluster.mongodb.net/modconnect

# AWS S3 (for file uploads)
AWS_ACCESS_KEY_ID=your_access_key_id
AWS_SECRET_ACCESS_KEY=your_secret_access_key
AWS_REGION=ap-southeast-1
AWS_S3_BUCKET_NAME=your_bucket_name

# Groq API (for AI content moderation)
GROQ_API_KEY=your_groq_api_key

# Optional
NODE_ENV=development
```

See `.env.example` for a complete template.

### Running the Application

```bash
# Development mode (with hot reload)
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
```

Application runs at: `http://localhost:3000`

---

## Architecture Overview

ModConnect follows a **full-stack monolithic architecture** using Next.js App Router:

```
┌─────────────────────────────────────────────────────────┐
│                      Frontend Layer                     │
│  Next.js 15 App Router │ React 19 │ TypeScript         │
│  Tailwind CSS │ shadcn/ui │ Radix UI                   │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────┴────────────────────────────────────┐
│                  Authentication Layer                   │
│              Clerk (OAuth, Session Management)          │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────┴────────────────────────────────────┐
│                    Application Layer                    │
│  API Routes (REST) │ Server Actions (RPC)              │
│  Business Logic │ Validation                            │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────┴────────────────────────────────────┐
│                     Database Layer                      │
│          MongoDB (Mongoose ODM) │ Atlas                 │
└─────────────────────────────────────────────────────────┘
```

### Communication Flow

**1. User Authentication**
```
User → Clerk UI → Clerk API → JWT Token → Next.js Middleware → MongoDB Sync
```

**2. Data Fetching**
```
Client Component → API Route → Server Action → MongoDB → Response
```

**3. Form Submission**
```
Form → Server Action → MongoDB → Revalidation → Client Update
```

---

## Documentation Index

### Core Documentation

| Document | Description |
|----------|-------------|
| **[DATABASE.md](./DATABASE.md)** | Complete database schema, models, relationships, and indexes |
| **[API.md](./API.md)** | All REST API endpoints with request/response examples |
| **[ACTIONS.md](./ACTIONS.md)** | Server Actions documentation (business logic layer) |
| **[FRONTEND.md](./FRONTEND.md)** | Frontend architecture, components, routing, and patterns |

### Additional Resources
- [Clerk Documentation](https://clerk.com/docs) - Authentication
- [Next.js Documentation](https://nextjs.org/docs) - Framework
- [Mongoose Documentation](https://mongoosejs.com/docs/) - ODM
- [Tailwind CSS](https://tailwindcss.com/docs) - Styling
- [shadcn/ui](https://ui.shadcn.com/) - Component library

---

## Technology Stack

### Frontend
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript 5
- **UI Library**: React 19
- **Styling**: Tailwind CSS 4
- **Components**: Radix UI + shadcn/ui
- **Forms**: React Hook Form + Zod
- **Animations**: Motion (Framer Motion)
- **Icons**: Lucide React

### Backend
- **Runtime**: Node.js 20+
- **API**: Next.js API Routes + Server Actions
- **Database**: MongoDB (with Mongoose ODM)
- **Authentication**: Clerk
- **Validation**: Zod

### DevOps
- **Build Tool**: Next.js Turbopack
- **Linter**: ESLint
- **Hosting**: Vercel (recommended)
- **Database Hosting**: MongoDB Atlas (recommended)

---

## Key Features

### ✅ Implemented Features

#### 1. User Management
- User registration with NTU email validation (via Clerk)
- Onboarding flow (name, year, major)
- User profiles with karma system
- Activity tracking (threads, comments, votes)

#### 2. Course Forums
- Browse all courses with search and filters
- Join/leave course forums
- View course details (AUs, prerequisites, schedules, indexes)
- Course rating system (difficulty, workload, overall)
- Member count tracking

#### 3. Professor Forums
- Browse all professors with search
- Follow/unfollow professors
- View professor details (school, courses taught)
- Professor rating system (teaching, helpfulness, overall)
- Follower count tracking

#### 4. Discussion Threads
- Create threads (4 types: discussion, notes, question, review)
- Thread tags and categorization
- Upvote/downvote system
- Comment system with nested replies
- Save/bookmark threads with BookmarkCheck icon toggle
- Share threads (copy URL to clipboard)
- View count tracking
- Edit/delete own threads via dropdown menu
- Toast notifications for all actions
- Edit dialog with title and content fields

#### 5. Comments
- Nested comment structure (replies)
- Upvote/downvote on comments
- Edit/delete own comments via dropdown menu
- Inline comment editing
- Thread context preservation
- Toast notifications for comment actions

#### 6. Voting System
- Upvote/downvote on threads and comments
- Toggle vote behavior (click again to remove)
- Change vote (upvote → downvote or vice versa)
- Optimistic UI updates
- Karma calculation

#### 7. Rating System
- Independent course and professor ratings
- Star-based ratings (1-5 scale)
- Category-specific ratings:
  - **Courses**: difficulty, workload, overall
  - **Professors**: teaching, helpfulness, overall
- Optional text reviews
- Semester tracking
- Aggregate rating display

#### 8. User Profile
- Profile overview with stats
- User's threads and comments
- Saved/bookmarked threads
- Upvoted content (upvotes)
- Activity history

#### 9. Authentication & Authorization
- Clerk-based authentication
- Onboarding gate for new users
- Owner-based authorization (edit/delete)
- UserContext provider for MongoDB ID management
- Dual ID system (Clerk ID for auth, MongoDB ID for data ownership)
- Session management
- Proper authorization checks on frontend and backend

---

### 🚧 Incomplete Features

#### Timetable System (Partially Implemented)
**Status**: Database models and server actions exist, but UI is incomplete

**Planned Features**:
- Individual timetable creation
- Course and index selection
- Schedule conflict detection
- Collaborative timetable groups
- Group member management
- Timetable visualization
- Export functionality

**What Exists**:
- ✅ Database models ([timetable.models.ts](../src/models/timetable.models.ts), [timetableGroup.models.ts](../src/models/timetableGroup.models.ts))
- ✅ Server actions ([timetable.actions.ts](../src/lib/actions/timetable.actions.ts))
- ✅ Conflict detection logic
- ❌ Frontend UI components
- ❌ Timetable visualization
- ❌ API routes

**To Complete**:
1. Create timetable UI pages (`/timetable`)
2. Build course selector component
3. Implement timetable grid visualization
4. Add group collaboration UI
5. Create API routes for timetable operations
6. Add export functionality (PDF, iCal, etc.)

---

### 🎯 Planned Enhancements

#### Moderation System
- Flagging inappropriate content
- Moderator dashboard
- Content review workflow
- Ban/suspend users

#### Search & Discovery
- Global search (threads, courses, professors)
- Advanced filtering
- Trending topics
- Recommended content

#### Notifications
- Real-time notifications
- Email notifications
- Activity feed

#### File Uploads
- Attach files to threads (notes PDFs, images)
- File type validation
- Storage integration (S3, Cloudinary)

#### Real-time Features
- Live comment updates (WebSocket)
- Online user presence
- Typing indicators

#### Analytics
- User engagement metrics
- Popular courses/professors
- Activity heatmaps
- Admin dashboard

---

## Project Structure

```
code/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (root)/            # Main app layout
│   │   ├── api/               # REST API routes
│   │   ├── forum/             # Forum pages
│   │   ├── onboarding/        # New user onboarding
│   │   ├── profile/           # User profile
│   │   ├── sign-in/           # Authentication
│   │   └── sign-up/
│   ├── components/            # React components
│   │   ├── forum/             # Forum-specific
│   │   ├── layout/            # Layout components
│   │   ├── profile/           # Profile components
│   │   └── ui/                # shadcn/ui base
│   ├── contexts/              # React Context providers
│   │   └── UserContext.tsx    # MongoDB user ID provider
│   ├── lib/                   # Utilities
│   │   ├── actions/           # Server actions
│   │   ├── database.ts        # MongoDB connection
│   │   └── utils.ts           # Helper functions
│   ├── models/                # Mongoose models
│   │   ├── user.models.ts
│   │   ├── course.models.ts
│   │   ├── professor.models.ts
│   │   ├── thread.models.ts
│   │   ├── comment.models.ts
│   │   ├── vote.models.ts
│   │   ├── rating.models.ts
│   │   ├── timetable.models.ts
│   │   └── timetableGroup.models.ts
│   ├── middleware.ts          # Auth middleware
│   └── types/                 # TypeScript types
├── public/                    # Static assets
├── docs/                      # Documentation
│   ├── README.md              # This file
│   ├── DATABASE.md
│   ├── API.md
│   ├── ACTIONS.md
│   └── FRONTEND.md
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.ts
└── .env.local                 # Environment variables (not in git)
```

---

## Development Workflow

### Git Workflow
```bash
# Create feature branch
git checkout -b feature/your-feature

# Make changes
git add .
git commit -m "feat: add new feature"

# Push to remote
git push origin feature/your-feature

# Create pull request
```

### Commit Message Convention
```
feat: Add new feature
fix: Fix bug
docs: Update documentation
style: Format code
refactor: Refactor code
test: Add tests
chore: Update dependencies
```

---

### Database Seeding
To populate the database with sample data:

```bash
# Create seed script (not included, need to implement)
node scripts/seed.js
```

**Sample Data Needed**:
- Courses (from NTU course catalog)
- Professors (from NTU faculty directory)
- Sample threads and comments
- Sample ratings

---

### Testing (Not Implemented)
```bash
# Unit tests
npm test

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e
```

**Testing Stack** (to be added):
- Jest for unit tests
- React Testing Library for component tests
- Playwright for E2E tests

---

## Deployment

### Vercel Deployment (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Production deployment
vercel --prod
```

**Environment Variables**: Set in Vercel dashboard
- `MONGODB_URI`
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`

---

### Manual Deployment

```bash
# Build application
npm run build

# Start production server
npm start
```

**Requirements**:
- Node.js runtime
- MongoDB connection
- Environment variables configured

---

### Database Setup

#### MongoDB Atlas (Cloud)
1. Create account at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create cluster
3. Get connection string
4. Add to `MONGODB_URI` in `.env.local`

#### Local MongoDB
```bash
# Install MongoDB locally
brew install mongodb-community  # macOS
# or download from mongodb.com

# Start MongoDB
brew services start mongodb-community

# Connection string
MONGODB_URI=mongodb://localhost:27017/modconnect
```

---

## Incomplete Features

### Timetable Feature - Implementation Guide

If you want to complete the timetable feature:

#### Step 1: Create UI Pages
```
src/app/timetable/
├── layout.tsx          # Timetable layout
├── page.tsx            # Timetable home
├── [timetableId]/
│   └── page.tsx        # Individual timetable view
└── groups/
    ├── page.tsx        # Group list
    └── [groupId]/
        └── page.tsx    # Group timetable
```

#### Step 2: Create Components
```
src/components/timetable/
├── TimetableGrid.tsx       # Visual timetable grid
├── CourseSelector.tsx      # Course selection UI
├── IndexSelector.tsx       # Index selection UI
├── ConflictDetector.tsx    # Conflict warning display
├── CreateTimetableDialog.tsx
└── TimetableGroupCard.tsx
```

#### Step 3: Create API Routes
```
src/app/api/timetable/
├── route.ts                     # GET, POST
├── [timetableId]/
│   └── route.ts                 # GET, PATCH, DELETE
└── groups/
    └── route.ts                 # GET, POST
```

#### Step 4: Wire Everything Together
1. Create pages and components
2. Connect to existing server actions
3. Add navigation links to sidebar
4. Test functionality
5. Add documentation

---

## Contributing

### Code Style
- Use TypeScript for type safety
- Follow ESLint rules
- Use Prettier for formatting (not configured, should be added)
- Write meaningful commit messages

### Pull Request Process
1. Create feature branch
2. Implement feature
3. Test thoroughly
4. Update documentation
5. Create pull request
6. Get code review
7. Merge to main

---

## Troubleshooting

### Common Issues

#### Database Connection Failed
```
Error: MongoNetworkError
```
**Solution**: Check `MONGODB_URI` in `.env.local`, ensure MongoDB is running

#### Clerk Authentication Error
```
Error: Clerk publishable key not found
```
**Solution**: Verify Clerk environment variables are set correctly

#### Build Errors
```
Error: Module not found
```
**Solution**: Run `npm install` to ensure all dependencies are installed

#### Port Already in Use
```
Error: Port 3000 already in use
```
**Solution**: Kill process on port 3000 or use different port:
```bash
PORT=3001 npm run dev
```

---

## License

[Add License Information]

---

## Contact & Support

For questions or issues:
- Create an issue in the repository
- Contact the development team
- Check documentation in `/docs` folder

---

## Changelog

### Recent Updates (October 5, 2025)

#### 🔄 Authorization Architecture Overhaul
- **Created UserContext Provider** ([src/contexts/UserContext.tsx](../src/contexts/UserContext.tsx))
  - Provides MongoDB user ID globally via React Context
  - Solves Clerk ID vs MongoDB ID mismatch for authorization checks
  - Fetches `/api/user/me` on mount
  - Wraps app in root layout

- **New API Endpoint**: `GET /api/user/me`
  - Returns current user's MongoDB profile data
  - Used by UserContext to get MongoDB `_id`
  - Enables proper authorization checks on frontend

- **Updated Authorization Pattern**:
  - Frontend: `const { mongoId } = useUser()` → Compare with `thread.authorId`
  - Backend: Clerk ID → MongoDB ID resolution in server actions
  - Fixed bug where author checks always returned false

#### ✨ Enhanced Thread & Comment UI
- **Thread Detail Pages**:
  - Added standalone Save button (Bookmark/BookmarkCheck icon toggle)
  - Added standalone Share button (copies URL with toast)
  - Moved Edit/Delete into 3-dot dropdown menu (author-only)
  - Added Edit Thread dialog with title and content fields
  - All actions now show toast notifications

- **Comment System**:
  - Added 3-dot dropdown menu for comment authors
  - Inline comment editing with Save/Cancel
  - Delete with confirmation prompt
  - Toast notifications for all comment actions

- **ThreadCard Component**:
  - Added 3-dot dropdown menu (always visible)
  - Save, Share available to all users
  - Edit, Delete only for thread authors
  - BookmarkCheck icon for saved state
  - Share button copies URL to clipboard

- **CommentCard Component**:
  - Dropdown menu replaces inline Edit/Delete buttons
  - Only visible for comment authors
  - Proper authorization using MongoDB ID comparison

#### 🎨 UI/UX Improvements
- **Toast Notifications** (Sonner):
  - Added Toaster component to root layout
  - Success messages for create/edit/delete/save
  - Error messages for failed operations
  - Share confirmation toast

- **Icons** (Lucide React):
  - `BookmarkCheck` for saved threads
  - `Bookmark` for unsaved threads
  - `Share2` for share button
  - `MoreHorizontal` for dropdown trigger
  - `Edit2`, `Trash2` for menu items

#### 🔧 API & Server Actions
- **Thread Management**:
  - ✅ `PATCH /api/forum/threads/[threadId]` - Update thread
  - ✅ `DELETE /api/forum/threads/[threadId]` - Delete thread
  - ✅ Cascade deletes (comments, votes)

- **Comment Management**:
  - ✅ `PATCH /api/forum/comments/[commentId]` - Update comment
  - ✅ `DELETE /api/forum/comments/[commentId]` - Delete comment
  - ✅ Cascade deletes (votes)

#### 📚 Documentation Updates
- Updated **API.md** with `/api/user/me` endpoint
- Updated **FRONTEND.md** with UserContext documentation
- Updated **ACTIONS.md** with detailed authorization patterns
- Documented thread/comment CRUD operations
- Added toast notification usage examples

---

### Version 0.1.0 (Current)
- ✅ User authentication and onboarding
- ✅ Course and professor forums
- ✅ Thread and comment system with full CRUD
- ✅ Voting and rating system
- ✅ User profiles
- ✅ Authorization via UserContext provider
- ✅ Toast notifications
- ✅ Thread/comment edit and delete functionality
- 🚧 Timetable feature (partial)

### Planned for Version 0.2.0
- Complete timetable feature
- Add moderation tools
- Implement notifications
- Add file upload support
- Improve search functionality
- Replace browser confirm with custom dialog components

---

**Last Updated**: October 5, 2025

**Documentation maintained by**: Claude (AI Assistant)
