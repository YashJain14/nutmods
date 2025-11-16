import { Button } from '@/components/ui/button'
import { SignInButton, SignUpButton, SignedIn, SignedOut, UserButton } from '@clerk/nextjs'
import Link from 'next/link'

export function NavBar() {
  return (
    <header className="flex h-16 items-center justify-between gap-4 border-b px-4 w-full">
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <div className="grid grid-cols-2 gap-1">
                  <div className="w-1.5 h-1.5 bg-primary-foreground rounded-full"></div>
                  <div className="w-1.5 h-1.5 bg-primary-foreground rounded-full"></div>
                  <div className="w-1.5 h-1.5 bg-primary-foreground rounded-full"></div>
                  <div className="w-1.5 h-1.5 bg-primary-foreground rounded-full"></div>
                </div>
              </div>
              <div className="font-bold text-xl">
                <span className="text-primary">Mod</span>
                <span className="text-destructive">Connect</span>
              </div>
            </Link>
      <SignedIn>
        <nav className="flex items-center gap-4">
          <Link href="/forum/courses">
            <Button variant="ghost">Courses</Button>
          </Link>
          <Link href="/forum/professors">
            <Button variant="ghost">Professors</Button>
          </Link>
          <Link href="/timetable">
            <Button variant="ghost">Timetable</Button>
          </Link>
        </nav>
      </SignedIn>
      <div className="flex items-center gap-x-4">
        <SignedOut>
          <SignInButton>
            <Button variant="ghost">Sign in</Button>
          </SignInButton>
          <SignUpButton>
            <Button>Sign up</Button>
          </SignUpButton>
        </SignedOut>
        <SignedIn>
          <UserButton />
        </SignedIn>
      </div>
    </header>
  )
}
