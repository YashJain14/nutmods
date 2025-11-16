"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { BookOpen, Users } from "lucide-react"

export function ForumTabs() {
  const pathname = usePathname()
  
  const isCoursesActive = pathname.includes('/forum/courses') || pathname === '/forum'
  const isProfessorsActive = pathname.includes('/forum/professors')

  return (
    <div className="flex space-x-2">
      <Link href="/forum/courses">
        <Button 
          variant={isCoursesActive ? "default" : "outline"} 
          className="flex items-center space-x-2"
        >
          <BookOpen className="h-4 w-4" />
          <span>Modules</span>
        </Button>
      </Link>
      
      <Link href="/forum/professors">
        <Button 
          variant={isProfessorsActive ? "default" : "outline"}
          className="flex items-center space-x-2"
        >
          <Users className="h-4 w-4" />
          <span>Professors</span>
        </Button>
      </Link>
    </div>
  )
}