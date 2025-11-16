"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Home, User, Calendar, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { SheetTitle } from "@/components/ui/sheet"
// import { VisuallyHidden } from "@radix-ui/react-visually-hidden"
import { useAuth, useUser } from "@clerk/nextjs"

export function Sidebar() {
  const { signOut } = useAuth()
  const router = useRouter()
  const { user } = useUser()
  const handleSignOut = async () => {
    await signOut()
    router.push("/")
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Hidden title for accessibility */}
      {/* <VisuallyHidden> */}
        <SheetTitle></SheetTitle>
      {/* </VisuallyHidden> */}
      
      {/* User Profile Section */}
      <div className="p-6 text-center border-b">
        <div className="mb-4">
          <Avatar className="h-20 w-20 mx-auto">
            <AvatarImage src="/placeholder-avatar.jpg" alt="User Avatar" />
            <AvatarFallback className="bg-muted">
              <img 
                src="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMjAiIGZpbGw9IiM3RERERkYiLz4KPHN0ZW0gZmlsbD0iIzMzNzMzMyIgZD0iTTIwIDEyYzMgMCA1LjUgMi41IDUuNSA1LjVzLTIuNSA1LjUtNS41IDUuNS01LjUtMi41LTUuNS01LjUgMi41LTUuNSA1LjUtNS41em0wIDEuNWMtMi4yIDAtNCAyLjItNCA0czEuOCA0IDQgNC00LTItNC00IDEuOC00IDQtNHptMCAxNy41Yy0yLjMgMC00LjYtMS43LTYuNS00IC4yLS4zLjUtLjUuOC0uNUMyMCAyNSAyMCAyNSAyMCAyNXMwIDAgLjggMGMuNCAwIC42LjIuOC41LTEuOSAyLjMtNC4yIDQtNi42IDR6Ii8+Cjwvc3ZnPgo=" 
                alt="Default Avatar"
                className="w-full h-full object-cover rounded-full"
              />
            </AvatarFallback>
          </Avatar>
        </div>
        <h3 className="font-semibold text-lg text-foreground">{user?.username}</h3>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4">
        <div className="space-y-2">
          {/* <Link href="/" className="w-full">
            <Button variant="ghost" className="w-full justify-start space-x-3 h-12">
              <Home className="h-5 w-5" />
              <span>Home</span>
            </Button>
          </Link> */}
          
          <Link href="/profile" className="w-full">
            <Button variant="ghost" className="w-full justify-start space-x-3 h-12">
              <User className="h-5 w-5" />
              <span>Profile</span>
            </Button>
          </Link>
          
          <Link href="/timetable" className="w-full">
            <Button variant="ghost" className="w-full justify-start space-x-3 h-12">
              <Calendar className="h-5 w-5" />
              <span>Timetable</span>
            </Button>
          </Link>
        </div>
      </nav>

      {/* Sign Out Button */}
      <div className="p-4 border-t">
        <Button 
          variant="ghost" 
          onClick={handleSignOut}
          className="w-full justify-start space-x-3 h-12 text-destructive hover:text-destructive hover:bg-destructive/10"
        >
          <LogOut className="h-5 w-5" />
          <span>Sign Out</span>
        </Button>
      </div>
    </div>
  )
}