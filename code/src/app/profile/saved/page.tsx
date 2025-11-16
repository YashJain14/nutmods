// Updated src/app/profile/saved/page.tsx

"use client"

import { useState, useEffect } from "react"
import { useUser } from "@clerk/nextjs"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ProfileHeader } from "@/components/profile/ProfileHeader"
import { ThreadCard } from "@/components/forum/ThreadCard"
import { Search } from "lucide-react"

// Updated interface to match ThreadCard expectations
interface Thread {
  _id: string
  title: string
  content: string
  authorId: string // Updated from authorClerkId
  authorName: string
  createdAt: string | Date
  upvotes: number
  downvotes: number
  commentCount: number // Updated from comments
  views: number
  tags?: string[] // Made optional to match ThreadCard
  type: "discussion" | "notes" | "question" | "review" // Specific types
  forumType: "course" | "professor" // Specific types
  forumId: string
  forumName?: string // Made optional
  attachments?: any[] // Added optional property
  isModerated?: boolean // Added optional property
  isHidden?: boolean // Added optional property
}

export default function ProfileSavedPage() {
  const { user } = useUser()
  const [savedThreads, setSavedThreads] = useState<Thread[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [filteredThreads, setFilteredThreads] = useState<Thread[]>([])

  useEffect(() => {
    if (user) {
      fetchSavedThreads()
    }
  }, [user])

  useEffect(() => {
    if (searchQuery) {
      const filtered = savedThreads.filter(thread =>
        thread.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        thread.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        thread.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      )
      setFilteredThreads(filtered)
    } else {
      setFilteredThreads(savedThreads)
    }
  }, [searchQuery, savedThreads])

  const fetchSavedThreads = async () => {
    try {
      const response = await fetch(`/api/user/saved-threads`)
      if (response.ok) {
        const data = await response.json()
        
        // Map the API response to match ThreadCard expectations
        const mappedThreads: Thread[] = (data.threads || []).map((thread: any) => ({
          _id: thread._id,
          title: thread.title,
          content: thread.content,
          authorId: thread.authorId || thread.authorClerkId, // Handle both field names
          authorName: thread.authorName,
          createdAt: thread.createdAt,
          upvotes: thread.upvotes || 0,
          downvotes: thread.downvotes || 0,
          commentCount: thread.commentCount || thread.comments || 0, // Handle both field names
          views: thread.views || 0,
          tags: thread.tags || [],
          type: (thread.type || 'discussion') as "discussion" | "notes" | "question" | "review",
          forumType: (thread.forumType || 'course') as "course" | "professor",
          forumId: thread.forumId || '',
          forumName: thread.forumName,
          attachments: thread.attachments || [],
          isModerated: thread.isModerated || false,
          isHidden: thread.isHidden || false
        }))
        
        setSavedThreads(mappedThreads)
      }
    } catch (error) {
      console.error('Error fetching saved threads:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleVote = async (threadId: string, voteType: "upvote" | "downvote") => {
    try {
      const response = await fetch('/api/forum/vote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetId: threadId,
          targetType: 'thread',
          voteType,
        }),
      })

      if (response.ok) {
        // Refresh saved threads to get updated vote counts
        fetchSavedThreads()
      }
    } catch (error) {
      console.error('Error voting on thread:', error)
    }
  }

  const handleSaveThread = async (threadId: string) => {
    try {
      const response = await fetch(`/api/forum/threads/${threadId}/save`, {
        method: 'POST',
      })

      if (response.ok) {
        // Refresh saved threads
        fetchSavedThreads()
      }
    } catch (error) {
      console.error('Error saving thread:', error)
    }
  }

  if (!user) {
    return <div>Please sign in to view your profile.</div>
  }

  return (
    <div className="space-y-6">
      <ProfileHeader />

      <div className="flex items-center justify-between">
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              type="text"
              placeholder="Search here..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 w-full bg-muted border-none"
            />
          </div>
        </div>

        <Button variant="outline" className="ml-4">
          All
        </Button>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">Loading your saved threads...</p>
          </div>
        ) : filteredThreads.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              {searchQuery ? "No saved threads found matching your search." : "You haven't saved any threads yet."}
            </p>
          </div>
        ) : (
          filteredThreads.map((thread) => (
            <ThreadCard
              key={thread._id}
              thread={thread}
              userVote={undefined} // You might want to fetch user votes
              onVote={(voteType) => handleVote(thread._id, voteType)}
              onSave={() => handleSaveThread(thread._id)}
              isSaved={true} // Since these are saved threads, they're all saved
            />
          ))
        )}
      </div>
    </div>
  )
}