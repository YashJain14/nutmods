// Updated src/app/profile/upvoted/page.tsx - Fixed type property conflict

"use client"

import { useState, useEffect } from "react"
import { useUser } from "@clerk/nextjs"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ProfileHeader } from "@/components/profile/ProfileHeader"
import { ThreadCard } from "@/components/forum/ThreadCard"
import { CommentCard } from "@/components/forum/CommentCard"
import { Search } from "lucide-react"

// Base interfaces
interface BaseThread {
  _id: string
  title: string
  content: string
  authorId: string
  authorName: string
  createdAt: string | Date
  upvotes: number
  downvotes: number
  commentCount: number
  views: number
  tags?: string[]
  type: "discussion" | "notes" | "question" | "review" // Keep original thread type
  forumType: "course" | "professor"
  forumId: string
  forumName: string
  attachments?: any[]
  isModerated?: boolean
  isHidden?: boolean
}

interface BaseComment {
  _id: string
  content: string
  authorId: string
  authorName: string
  threadId: string
  threadTitle?: string
  parentCommentId?: string
  upvotes: number
  downvotes: number
  isModerated: boolean
  isHidden: boolean
  createdAt: string | Date
}

// Discriminated union types using 'itemType' instead of 'type'
interface UpvotedThread extends BaseThread {
  itemType: 'thread'  // Use 'itemType' as discriminator
}

interface UpvotedComment extends BaseComment {
  itemType: 'comment'  // Use 'itemType' as discriminator
}

type UpvotedItem = UpvotedThread | UpvotedComment

// Type guard functions using 'itemType'
function isThread(item: UpvotedItem): item is UpvotedThread {
  return item.itemType === 'thread'
}

function isComment(item: UpvotedItem): item is UpvotedComment {
  return item.itemType === 'comment'
}

export default function ProfileUpvotedPage() {
  const { user } = useUser()
  const [upvotes, setUpvotes] = useState<UpvotedItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [filteredUpvotes, setFilteredUpvotes] = useState<UpvotedItem[]>([])

  useEffect(() => {
    if (user) {
      fetchUpvotes()
    }
  }, [user])

  // Apply live search filtering whenever query or upvotes change
  useEffect(() => {
    if (searchQuery) {
      const filtered = upvotes.filter(item => {
        if (isThread(item)) {
          return item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                 item.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
                 item.tags?.some((tag: string) => tag.toLowerCase().includes(searchQuery.toLowerCase()))
        } else if (isComment(item)) {
          return item.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
                 (item.threadTitle && item.threadTitle.toLowerCase().includes(searchQuery.toLowerCase()))
        }
        return false
      })
      setFilteredUpvotes(filtered)
    } else {
      setFilteredUpvotes(upvotes)
    }
  }, [searchQuery, upvotes])

  // Fetch all upvoted threads and comments from backend
  const fetchUpvotes = async () => {
    try {
      const response = await fetch(`/api/user/upvotes`)
      if (response.ok) {
        const data = await response.json()
        
        // Map the API response to match component expectations
        const mappedUpvotes: UpvotedItem[] = (data.upvotes || []).map((item: any) => {
          if (item.type === 'thread') {
            const threadItem: UpvotedThread = {
              _id: item._id,
              title: item.title,
              content: item.content,
              authorId: item.authorId,
              authorName: item.authorName,
              createdAt: item.createdAt,
              upvotes: item.upvotes || 0,
              downvotes: item.downvotes || 0,
              commentCount: item.commentCount || 0,
              views: item.views || 0,
              tags: item.tags || [],
              type: (item.threadType || 'discussion') as "discussion" | "notes" | "question" | "review", // Use threadType for actual thread type
              forumType: (item.forumType as "course" | "professor") || 'course',
              forumId: item.forumId || '',
              forumName: item.forumName || '',
              attachments: item.attachments || [],
              isModerated: item.isModerated || false,
              isHidden: item.isHidden || false,
              itemType: 'thread'  // Set discriminator
            }
            return threadItem
          } else {
            const commentItem: UpvotedComment = {
              _id: item._id,
              content: item.content,
              authorId: item.authorId,
              authorName: item.authorName,
              threadId: item.threadId,
              threadTitle: item.threadTitle,
              parentCommentId: item.parentCommentId,
              upvotes: item.upvotes || 0,
              downvotes: item.downvotes || 0,
              isModerated: item.isModerated || false,
              isHidden: item.isHidden || false,
              createdAt: item.createdAt,
              itemType: 'comment'  // Set discriminator
            }
            return commentItem
          }
        })
        
        setUpvotes(mappedUpvotes)
      }
    } catch (error) {
      console.error('Error fetching upvotes:', error)
    } finally {
      setLoading(false)
    }
  }
  // Handle upvote/downvote actions for threads or comments
  const handleVote = async (targetId: string, targetType: "thread" | "comment", voteType: "upvote" | "downvote") => {
    try {
      const response = await fetch('/api/forum/vote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetId,
          targetType,
          voteType,
        }),
      })

      if (response.ok) {
        // Refresh upvotes to get updated vote counts
        fetchUpvotes()
      }
    } catch (error) {
      console.error('Error voting:', error)
    }
  }
  // Handle saving or unsaving a thread
  const handleSaveThread = async (threadId: string) => {
    try {
      const response = await fetch(`/api/forum/threads/${threadId}/save`, {
        method: 'POST',
      })

      if (response.ok) {
        // Refresh upvotes
        fetchUpvotes()
      }
    } catch (error) {
      console.error('Error saving thread:', error)
    }
  }
  // Ask user to sign in if not authenticated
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
            <p className="text-muted-foreground">Loading your upvotes...</p>
          </div>
        ) : filteredUpvotes.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              {searchQuery ? "No upvotes found matching your search." : "You haven't Upvoted anything yet."}
            </p>
          </div>
        ) : (
          filteredUpvotes.map((item) => (
            <div key={item._id}>
              {isThread(item) ? (
                <ThreadCard 
                  thread={item}  // Now TypeScript knows this is a proper thread
                  userVote={undefined} // You might want to fetch user votes
                  onVote={(voteType) => handleVote(item._id, 'thread', voteType)}
                  onSave={() => handleSaveThread(item._id)}
                  isSaved={true} // Since this is from upvotes, it's already saved
                />
              ) : (
                <div className="border rounded-lg p-4">
                  <div className="text-sm text-muted-foreground mb-2">
                    Upvoted comment on: {item.threadTitle || 'Thread'}
                  </div>
                  <CommentCard
                    comment={item}
                    currentUserId={user.id}
                    onVote={(voteType) => handleVote(item._id, 'comment', voteType)}
                    onReply={() => {
                      // Navigate to the thread where this comment was made
                      window.open(`/forum/threads/${item.threadId}`, '_blank')
                    }}
                    onEdit={() => {
                      // console.log('Edit comment:', item._id)
                    }}
                    onDelete={() => {
                      // console.log('Delete comment:', item._id)
                    }}
                  />
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}