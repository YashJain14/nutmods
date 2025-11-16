"use client"

import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MessageSquare, Bookmark, MoreHorizontal, Eye, Paperclip, Share2, Edit2, Trash2, BookmarkCheck, FileText, Image as ImageIcon } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { VoteButtons } from "./VoteButtons"
import { toast } from "sonner"
import { formatFileSize } from "@/lib/s3"
// Using built-in Date methods instead of date-fns

interface ThreadCardProps {
  thread: {
    _id: string
    title: string
    content: string
    authorName: string
    authorId: string
    type: "discussion" | "notes" | "question" | "review"
    tags?: string[]
    upvotes: number
    downvotes: number
    commentCount: number
    views: number
    attachments?: any[]
    createdAt: string | Date
    forumType: "course" | "professor"
    forumId: string
  }
  currentUserId?: string
  userVote?: "upvote" | "downvote" | null
  onVote?: (voteType: "upvote" | "downvote") => Promise<void>
  onSave?: () => void
  isSaved?: boolean
  onEdit?: () => void
  onDelete?: () => void
}

export function ThreadCard({
  thread,
  currentUserId,
  userVote,
  onVote,
  onSave,
  isSaved = false,
  onEdit,
  onDelete
}: ThreadCardProps) {
  const threadUrl = `/forum/${thread.forumType === 'course' ? 'courses' : 'professors'}/${thread.forumId}/threads/${thread._id}`
  const isAuthor = currentUserId === thread.authorId

  const handleShare = async () => {
    const baseUrl = process.env.NEXT_PUBLIC_URL || window.location.origin
    const url = `${baseUrl}${threadUrl}`

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
        toast.success("Link copied to clipboard!")
      } else {
        // Fallback for browsers that don't support clipboard API
        const textArea = document.createElement("textarea")
        textArea.value = url
        textArea.style.position = "fixed"
        textArea.style.left = "-999999px"
        document.body.appendChild(textArea)
        textArea.select()
        try {
          document.execCommand('copy')
          toast.success("Link copied to clipboard!")
        } catch (err) {
          toast.error("Failed to copy link")
        }
        document.body.removeChild(textArea)
      }
    } catch (error) {
      console.error('Error copying to clipboard:', error)
      toast.error("Failed to copy link")
    }
  }

  const typeColors = {
    discussion: "bg-primary/10 text-primary",
    notes: "bg-secondary/10 text-secondary-foreground",
    question: "bg-accent text-accent-foreground",
    review: "bg-muted text-muted-foreground"
  }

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

  const truncateContent = (content: string, maxLength: number = 150) => {
    if (content.length <= maxLength) return content
    return content.slice(0, maxLength) + "..."
  }

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex gap-3">
          {/* Vote buttons */}
          <div className="flex-shrink-0">
            <VoteButtons
              targetId={thread._id}
              targetType="thread"
              initialUpvotes={thread.upvotes}
              initialDownvotes={thread.downvotes}
              userVote={userVote}
              onVote={onVote}
              vertical={true}
            />
          </div>

          {/* Thread content */}
          <div className="flex-1 min-w-0">
            {/* Thread type and tags */}
            <div className="flex items-center gap-2 mb-2">
              <Badge className={typeColors[thread.type]}>
                {thread.type}
              </Badge>
              {thread.tags?.map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {thread.attachments && thread.attachments.length > 0 && (
                <Paperclip className="h-3 w-3 text-gray-500" />
              )}
            </div>

            {/* Title */}
            <Link href={threadUrl} className="group">
              <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors mb-2 line-clamp-2">
                {thread.title}
              </h3>
            </Link>

            {/* Content preview */}
            <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
              {truncateContent(thread.content)}
            </p>

            {/* Attachments preview */}
            {thread.attachments && thread.attachments.length > 0 && (
              <div className="mb-3 p-2 bg-muted/30 rounded-md border border-muted">
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                  <Paperclip className="h-3 w-3" />
                  <span className="font-medium">{thread.attachments.length} attachment{thread.attachments.length > 1 ? 's' : ''}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {thread.attachments.slice(0, 3).map((attachment, index) => {
                    const isImage = attachment.fileType?.startsWith("image/")
                    return (
                      <div
                        key={index}
                        className="flex items-center gap-1 text-xs bg-background px-2 py-1 rounded border"
                      >
                        {isImage ? (
                          <ImageIcon className="h-3 w-3 text-primary" />
                        ) : (
                          <FileText className="h-3 w-3 text-primary" />
                        )}
                        <span className="truncate max-w-[120px]">{attachment.filename}</span>
                      </div>
                    )
                  })}
                  {thread.attachments.length > 3 && (
                    <div className="flex items-center text-xs text-muted-foreground px-2 py-1">
                      +{thread.attachments.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Metadata */}
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-3">
                <span>by {thread.authorName}</span>
                <span>{formatDate(thread.createdAt)}</span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <Eye className="h-3 w-3" />
                  <span>{thread.views}</span>
                </div>
                <div className="flex items-center gap-1">
                  <MessageSquare className="h-3 w-3" />
                  <span>{thread.commentCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex-shrink-0 flex flex-col gap-1">
           {onSave && (
  <Button
    variant="ghost"
    size="sm"
    onClick={onSave}
    className={`p-1 h-6 w-6 ${isSaved ? 'text-primary' : 'text-muted-foreground'}`}
  >
    {isSaved ? (
      <BookmarkCheck className="h-3 w-3" />
    ) : (
      <Bookmark className="h-3 w-3" />
    )}
  </Button>
)}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleShare}
              className="p-1 h-6 w-6 text-muted-foreground hover:text-foreground"
            >
              <Share2 className="h-3 w-3" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="p-1 h-6 w-6 text-muted-foreground hover:text-foreground">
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
      </CardContent>
    </Card>
  )
}