// Updated src/app/profile/comments/page.tsx

"use client"

import { useState, useEffect } from "react"
import { useUser } from "@clerk/nextjs"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ProfileHeader } from "@/components/profile/ProfileHeader"
import { CommentCard } from "@/components/forum/CommentCard"
import { Search } from "lucide-react"

// Updated interface to match CommentCard expectations
interface Comment {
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

export default function ProfileCommentsPage() {
  const { user } = useUser()
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [filteredComments, setFilteredComments] = useState<Comment[]>([])

  useEffect(() => {
    if (user) {
      fetchUserComments()
    }
  }, [user])

  useEffect(() => {
    if (searchQuery) {
      const filtered = comments.filter(comment =>
        comment.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (comment.threadTitle && comment.threadTitle.toLowerCase().includes(searchQuery.toLowerCase()))
      )
      setFilteredComments(filtered)
    } else {
      setFilteredComments(comments)
    }
  }, [searchQuery, comments])

  const fetchUserComments = async () => {
    try {
      const response = await fetch(`/api/user/comments`)
      if (response.ok) {
        const data = await response.json()
        
        // Map the API response to match CommentCard expectations
        const mappedComments = (data.comments || []).map((comment: any) => ({
          _id: comment._id,
          content: comment.content,
          authorId: comment.authorId, // Use authorId from API
          authorName: comment.authorName,
          threadId: comment.threadId,
          threadTitle: comment.threadTitle,
          parentCommentId: comment.parentCommentId,
          upvotes: comment.upvotes || 0,
          downvotes: comment.downvotes || 0,
          isModerated: comment.isModerated || false, // Default to false if not provided
          isHidden: comment.isHidden || false, // Default to false if not provided
          createdAt: comment.createdAt
        }))
        
        setComments(mappedComments)
      }
    } catch (error) {
      console.error('Error fetching user comments:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleVote = async (commentId: string, voteType: "upvote" | "downvote") => {
    try {
      const response = await fetch('/api/forum/vote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetId: commentId,
          targetType: 'comment',
          voteType,
        }),
      })

      if (response.ok) {
        // Refresh comments to get updated vote counts
        fetchUserComments()
      }
    } catch (error) {
      console.error('Error voting on comment:', error)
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
            <p className="text-muted-foreground">Loading your comments...</p>
          </div>
        ) : filteredComments.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              {searchQuery ? "No comments found matching your search." : "You haven't made any comments yet."}
            </p>
          </div>
        ) : (
          filteredComments.map((comment) => (
            <div key={comment._id} className="border rounded-lg p-4">
              <div className="text-sm text-muted-foreground mb-2">
                Comment on: {comment.threadTitle || 'Thread'}
              </div>
              <CommentCard
                comment={comment}
                currentUserId={user.id}
                onVote={(voteType) => handleVote(comment._id, voteType)}
                onReply={() => {
                  // Navigate to the thread where this comment was made
                  window.open(`/forum/threads/${comment.threadId}`, '_blank')
                }}
                onEdit={() => {
                  // Could implement inline editing here
                  // console.log('Edit comment:', comment._id)
                }}
                onDelete={() => {
                  // Could implement comment deletion here
                  // console.log('Delete comment:', comment._id)
                }}
              />
            </div>
          ))
        )}
      </div>
    </div>
  )
}