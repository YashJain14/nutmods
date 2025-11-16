"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Reply, MoreHorizontal, Edit2, Trash2 } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { VoteButtons } from "./VoteButtons"

interface CommentCardProps {
  comment: {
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
  currentUserId?: string
  userVote?: "upvote" | "downvote" | null
  depth?: number
  onVote?: (voteType: "upvote" | "downvote") => Promise<void>
  onReply?: () => void
  onEdit?: () => void
  onDelete?: () => void
  children?: React.ReactNode
}

export function CommentCard({
  comment,
  currentUserId,
  userVote,
  depth = 0,
  onVote,
  onReply,
  onEdit,
  onDelete,
  children
}: CommentCardProps) {
  const isAuthor = currentUserId === comment.authorId
  const maxDepth = 3 // Maximum nesting level

  const formatDate = (date: string | Date) => {
    try {
      const now = new Date()
      const then = new Date(date)
      const diffMs = now.getTime() - then.getTime()
      const diffMinutes = Math.floor(diffMs / (1000 * 60))
      const diffHours = Math.floor(diffMinutes / 60)
      const diffDays = Math.floor(diffHours / 24)

      if (diffMinutes < 1) return "just now"
      if (diffMinutes < 60) return `${diffMinutes}m ago`
      if (diffHours < 24) return `${diffHours}h ago`
      if (diffDays < 30) return `${diffDays}d ago`
      return then.toLocaleDateString()
    } catch {
      return "Unknown time"
    }
  }

  if (comment.isHidden && !isAuthor) {
    return (
      <div className="text-muted-foreground italic text-sm py-2">
        [Comment removed by moderator]
      </div>
    )
  }

  return (
    <div className={`${depth > 0 ? 'ml-6 border-l-2 border-border pl-4' : ''}`}>
      <Card className="shadow-sm">
        <CardContent className="p-3">
          <div className="flex gap-3">
            {/* Vote buttons */}
            <div className="flex-shrink-0">
              <VoteButtons
                targetId={comment._id}
                targetType="comment"
                initialUpvotes={comment.upvotes}
                initialDownvotes={comment.downvotes}
                userVote={userVote}
                onVote={onVote}
                vertical={true}
              />
            </div>

            {/* Comment content */}
            <div className="flex-1 min-w-0">
              {/* Author and timestamp */}
              <div className="flex items-center gap-2 mb-2">
                <span className="font-medium text-sm text-foreground">
                  {comment.authorName}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatDate(comment.createdAt)}
                </span>
                {comment.isModerated && (
                  <span className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded">
                    Moderated
                  </span>
                )}
              </div>

              {/* Comment content */}
              <div className="text-foreground text-sm mb-3 whitespace-pre-wrap">
                {comment.content}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                {onReply && depth < maxDepth && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onReply}
                    className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <Reply className="h-3 w-3 mr-1" />
                    Reply
                  </Button>
                )}

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-1 text-muted-foreground hover:text-foreground"
                    >
                      <MoreHorizontal className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {isAuthor && onEdit && (
                      <DropdownMenuItem onClick={onEdit}>
                        <Edit2 className="h-3 w-3 mr-2" />
                        Edit
                      </DropdownMenuItem>
                    )}
                    {isAuthor && onDelete && (
                      <DropdownMenuItem onClick={onDelete} className="text-destructive">
                        <Trash2 className="h-3 w-3 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    )}
                    {!isAuthor && (
                      <DropdownMenuItem disabled className="text-muted-foreground text-xs">
                        No actions available
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Nested replies */}
      {children && (
        <div className="mt-2">
          {children}
        </div>
      )}
    </div>
  )
}