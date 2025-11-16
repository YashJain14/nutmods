"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { MessageSquare, MessageCircle, Bookmark, Heart } from "lucide-react"

export function ProfileTabs() {
  const pathname = usePathname()

  const isThreadsActive = pathname === '/profile' || pathname.includes('/profile/threads')
  const isCommentsActive = pathname.includes('/profile/comments')
  const isSavedActive = pathname.includes('/profile/saved')
  const isUpvotedActive = pathname.includes('/profile/upvoted')


  return (
    <div className="flex space-x-2">
      <Link href="/profile/threads">
        <Button
          variant={isThreadsActive ? "default" : "outline"}
          className="flex items-center space-x-2"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Threads</span>
        </Button>
      </Link>

      <Link href="/profile/comments">
        <Button
          variant={isCommentsActive ? "default" : "outline"}
          className="flex items-center space-x-2"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Comments</span>
        </Button>
      </Link>

      <Link href="/profile/saved">
        <Button
          variant={isSavedActive ? "default" : "outline"}
          className="flex items-center space-x-2"
        >
          <Bookmark className="h-4 w-4" />
          <span>Saved</span>
        </Button>
      </Link>

      <Link href="/profile/upvoted">
        <Button
          variant={isUpvotedActive ? "default" : "outline"}
          className="flex items-center space-x-2"
        >
          <Heart className="h-4 w-4" />
          <span>Upvoted</span>
        </Button>
      </Link>


    </div>
  )
}