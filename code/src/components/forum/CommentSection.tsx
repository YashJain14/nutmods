"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent } from "@/components/ui/card"
import { MessageSquare, Send } from "lucide-react"
import { CommentCard } from "./CommentCard"

interface Comment {
  _id: string
  content: string
  authorId: string
  authorName: string
  threadId: string
  parentCommentId?: string
  upvotes: number
  downvotes: number
  isModerated: boolean
  isHidden: boolean
  createdAt: string | Date
}

interface CommentWithChildren extends Comment {
  children: CommentWithChildren[]
}

interface CommentSectionProps {
  comments: Comment[]
  currentUserId?: string
  userVotes?: Record<string, "upvote" | "downvote">
  onCreateComment?: (content: string, parentCommentId?: string) => Promise<void>
  onVoteComment?: (commentId: string, voteType: "upvote" | "downvote") => Promise<void>
  onEditComment?: (commentId: string, content: string) => Promise<void>
  onDeleteComment?: (commentId: string) => Promise<void>
  loading?: boolean
}

export function CommentSection({
  comments,
  currentUserId,
  userVotes = {},
  onCreateComment,
  onVoteComment,
  onEditComment,
  onDeleteComment,
  loading = false
}: CommentSectionProps) {
  const [newComment, setNewComment] = useState("")
  const [replyingToId, setReplyingToId] = useState<string | null>(null)
  const [replyContent, setReplyContent] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Organize comments into a tree structure
  const organizeComments = (comments: Comment[]): CommentWithChildren[] => {
    const commentMap = new Map<string, CommentWithChildren>()
    const rootComments: CommentWithChildren[] = []

    // Initialize all comments with empty children array
    comments.forEach(comment => {
      commentMap.set(comment._id, { ...comment, children: [] })
    })

    // Build the tree structure
    comments.forEach(comment => {
      const commentWithChildren = commentMap.get(comment._id)!
      if (comment.parentCommentId) {
        const parent = commentMap.get(comment.parentCommentId)
        if (parent) {
          parent.children.push(commentWithChildren)
        }
      } else {
        rootComments.push(commentWithChildren)
      }
    })

    // Sort by creation date (oldest first for comments)
    const sortComments = (comments: CommentWithChildren[]) => {
      comments.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      comments.forEach(comment => {
        if (comment.children.length > 0) {
          sortComments(comment.children)
        }
      })
    }

    sortComments(rootComments)
    return rootComments
  }

  const organizedComments = organizeComments(comments)

  const handleSubmitComment = async (content: string, parentCommentId?: string) => {
    if (!content.trim() || !onCreateComment || isSubmitting) return

    setIsSubmitting(true)
    try {
      await onCreateComment(content.trim(), parentCommentId)
      if (parentCommentId) {
        setReplyContent("")
        setReplyingToId(null)
      } else {
        setNewComment("")
      }
    } catch (error) {
      console.error("Error creating comment:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditComment = async (commentId: string, content: string) => {
    if (!content.trim() || !onEditComment || isSubmitting) return

    setIsSubmitting(true)
    try {
      await onEditComment(commentId, content.trim())
      setEditingId(null)
      setEditContent("")
    } catch (error) {
      console.error("Error editing comment:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderComment = (comment: CommentWithChildren, depth = 0) => {
    const isEditing = editingId === comment._id
    const isReplying = replyingToId === comment._id

    return (
      <div key={comment._id}>
        {isEditing ? (
          <Card className="shadow-sm mb-3">
            <CardContent className="p-3">
              <Textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                placeholder="Edit your comment..."
                className="mb-2"
                rows={3}
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => handleEditComment(comment._id, editContent)}
                  disabled={isSubmitting || !editContent.trim()}
                >
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditingId(null)
                    setEditContent("")
                  }}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <CommentCard
            comment={comment}
            currentUserId={currentUserId}
            userVote={userVotes[comment._id]}
            depth={depth}
            onVote={onVoteComment ? (voteType) => onVoteComment(comment._id, voteType) : undefined}
            onReply={() => setReplyingToId(comment._id)}
            onEdit={() => {
              setEditingId(comment._id)
              setEditContent(comment.content)
            }}
            onDelete={onDeleteComment ? () => onDeleteComment(comment._id) : undefined}
          />
        )}

        {/* Reply form */}
        {isReplying && (
          <div className="ml-6 mt-2">
            <Card className="shadow-sm">
              <CardContent className="p-3">
                <Textarea
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder={`Reply to ${comment.authorName}...`}
                  className="mb-2"
                  rows={3}
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleSubmitComment(replyContent, comment._id)}
                    disabled={isSubmitting || !replyContent.trim()}
                  >
                    <Send className="h-3 w-3 mr-1" />
                    Reply
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setReplyingToId(null)
                      setReplyContent("")
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Render nested comments */}
        {comment.children.length > 0 && (
          <div className="mt-2">
            {comment.children.map(childComment =>
              renderComment(childComment, depth + 1)
            )}
          </div>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <MessageSquare className="h-5 w-5" />
          <h3 className="font-semibold">Comments</h3>
        </div>
        {[1, 2, 3].map(i => (
          <div key={i} className="animate-pulse">
            <div className="bg-gray-200 rounded-lg h-20"></div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5" />
        <h3 className="font-semibold">
          Comments ({comments.length})
        </h3>
      </div>

      {/* New comment form */}
      {currentUserId && onCreateComment && (
        <Card>
          <CardContent className="p-4">
            <Textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Share your thoughts..."
              className="mb-3"
              rows={3}
            />
            <Button
              onClick={() => handleSubmitComment(newComment)}
              disabled={isSubmitting || !newComment.trim()}
              className="flex items-center gap-2"
            >
              <Send className="h-4 w-4" />
              Post Comment
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Comments list */}
      <div className="space-y-3">
        {organizedComments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No comments yet</p>
            {currentUserId && (
              <p className="text-sm text-muted-foreground">Be the first to share your thoughts!</p>
            )}
          </div>
        ) : (
          organizedComments.map(comment => renderComment(comment))
        )}
      </div>
    </div>
  )
}