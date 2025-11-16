import { ClerkProvider } from '@clerk/nextjs'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import '../globals.css'

export default async function OnboardingLayout({ 
  children 
}: { 
  children: React.ReactNode 
}) {
  const { sessionClaims, userId } = await auth()
  
  // If user has already completed onboarding, redirect to home
  if (sessionClaims?.metadata?.onboardingComplete === true) {
    redirect('/forum')
  }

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

  return (
    <ClerkProvider>
        <html lang="en" className="h-full" suppressHydrationWarning>
          <body className=" flex min-h-full flex-col antialiased">
      {children}
      </body>
      </html>
      </ClerkProvider>
    
  )
}