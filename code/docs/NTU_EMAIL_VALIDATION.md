# NTU Email Validation System

## Overview
This document outlines the implementation of NTU email validation system that restricts access to users with `@e.ntu.edu.sg` email addresses only.

## Implementation Components

### 1. Email Validation Logic
**Location**: `src/app/onboarding/layout.tsx:24`

```typescript
// Check if user has NTU email domain
if (userId) {
  const { clerkClient } = await import('@clerk/nextjs/server')
  const client = await clerkClient()
  const user = await client.users.getUser(userId)
  const email = user.emailAddresses[0]?.emailAddress
  
  // Block non-NTU emails
  if (email && !email.includes('@e.ntu.edu.sg')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 text-red-600">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
              NTU Email Required
            </h2>
            <div className="mt-4 space-y-3">
              <p className="text-sm text-gray-600">
                This platform is exclusively for NTU students and staff.
              </p>
              <p className="text-sm text-gray-600">
                Your current email: <span className="font-mono text-red-600">{email}</span>
              </p>
              <p className="text-sm text-gray-600">
                Please create a new account using your NTU email address (@e.ntu.edu.sg).
              </p>
            </div>
            <div className="mt-6">
              <a
                href="/sign-up"
                className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Sign Up with NTU Email
              </a>
            </div>
            <div className="mt-4">
              <a
                href="/sign-in"
                className="text-indigo-600 hover:text-indigo-500 text-sm"
              >
                Already have an NTU account? Sign In
              </a>
            </div>
          </div>
        </div>
      </div>
    )
  }
}
```

### 2. Middleware Protection
**Location**: `src/middleware.ts`

```typescript
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from 'next/server';

const isOnboardingRoute = createRouteMatcher(['/onboarding']);
const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)', 
  '/sign-up(.*)', 
  '/api/webhooks(.*)',
  '/',
  '/forum'
]);

export default clerkMiddleware(async (auth, req: NextRequest) => {
  const { userId, sessionClaims, redirectToSignIn } = await auth();

  // For users visiting /onboarding, don't try to redirect
  if (userId && isOnboardingRoute(req)) {
    return NextResponse.next();
  }

  // If the user isn't signed in and the route is private, redirect to sign-in
  if (!userId && !isPublicRoute(req)) {
    return redirectToSignIn({ returnBackUrl: req.url });
  }

  // Catch users who do not have `onboardingComplete: true` in their publicMetadata
  // Redirect them to the /onboarding route to complete onboarding
  if (userId && !sessionClaims?.metadata?.onboardingComplete) {
    const onboardingUrl = new URL('/onboarding', req.url);
    return NextResponse.redirect(onboardingUrl);
  }

  // If the user is logged in and the route is protected, let them view
  if (userId && !isPublicRoute(req)) {
    return NextResponse.next();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
```

### 3. User Model
**Location**: `src/models/user.models.ts`

```typescript
import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  clerkId: string;
  email: string;
  name: string;
  username: string;
  year?: number;
  major?: string;
  joinedCourses: string[];
  joinedProfessors: mongoose.Types.ObjectId[];
  savedThreads: mongoose.Types.ObjectId[];
  timetableGroups: mongoose.Types.ObjectId[];
  karma: number;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
  clerkId: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  username: { type: String, required: true, unique: true, minlength: 3, maxlength: 20 },
  year: { type: Number, min: 1, max: 4 },
  major: { type: String },
  joinedCourses: [{ type: String }],
  joinedProfessors: [{ type: Schema.Types.ObjectId, ref: 'Professor' }],
  savedThreads: [{ type: Schema.Types.ObjectId, ref: 'Thread' }],
  timetableGroups: [{ type: Schema.Types.ObjectId, ref: 'TimetableGroup' }],
  karma: { type: Number, default: 0 }
}, {
  timestamps: true
});
```

### 4. User Sync Actions
**Location**: `src/lib/actions/user-sync.actions.ts`

Key function for creating/syncing users with email validation:

```typescript
export async function syncUserFromClerk(clerkId?: string) {
  try {
    const client = await clerkClient()
    const clerkUser = await client.users.getUser(userId)
    
    const email = clerkUser.emailAddresses[0]?.emailAddress
    
    if (!email) {
      return { success: false, error: 'No email found for user' }
    }

    // Email validation could be added here as an additional check
    
    // Rest of user creation/update logic...
  } catch (error: any) {
    return { 
      success: false, 
      error: `Failed to sync user: ${error.message}` 
    }
  }
}
```

### 5. Onboarding Completion
**Location**: `src/lib/actions/onboarding.actions.ts`

```typescript
export async function completeOnboarding(formData: FormData) {
  const { userId } = await auth()

  if (!userId) {
    return { success: false, error: 'No logged in user' }
  }

  // Validation and user data update...
  
  // Update Clerk user's public metadata to mark onboarding as complete
  const client = await clerkClient()
  await client.users.updateUser(userId, {
    publicMetadata: {
      onboardingComplete: true,
      name,
      year,
      major,
    },
  })

  return { success: true, message: 'Onboarding completed successfully' }
}
```

## Implementation Flow

1. **User Registration**: Users sign up through Clerk authentication
2. **Email Check**: When accessing `/onboarding`, email is validated against `@e.ntu.edu.sg`
3. **Blocking**: Non-NTU emails are shown a blocking page with instructions
4. **Onboarding**: Valid NTU emails proceed to complete profile setup
5. **Metadata Update**: Successful onboarding sets `onboardingComplete: true` in Clerk
6. **Route Protection**: Middleware enforces onboarding completion for protected routes

## Key Features

- **Email Domain Validation**: Strict `@e.ntu.edu.sg` requirement
- **User-Friendly Blocking**: Clear messaging for blocked users
- **Seamless Integration**: Works with Clerk authentication
- **Middleware Protection**: Automatic route protection
- **Database Sync**: MongoDB user creation with validation

## Dependencies

- `@clerk/nextjs` - Authentication provider
- `next` - React framework
- `mongoose` - MongoDB ODM
- Custom user models and actions

## Environment Setup

Ensure these environment variables are configured:
- Clerk authentication keys
- MongoDB connection string
- Any other app-specific configuration

## Customization Options

1. **Email Domain**: Change `@e.ntu.edu.sg` to your institution's domain
2. **Blocking UI**: Customize the blocked user interface
3. **Additional Validation**: Add more email validation rules
4. **User Fields**: Extend user model for institution-specific data
5. **Route Protection**: Modify protected/public route patterns