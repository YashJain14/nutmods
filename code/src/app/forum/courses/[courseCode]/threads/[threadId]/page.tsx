"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { useUser } from "@/contexts/UserContext"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { CommentSection } from "@/components/forum/CommentSection"
import { VoteButtons } from "@/components/forum/VoteButtons"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  ArrowLeft,
  Eye,
  MessageSquare,
  Bookmark,
  BookmarkCheck,
  Share2,
  MoreHorizontal,
  Edit2,
  Trash2,
  Paperclip,
  BookOpen,
  FileText,
  Image as ImageIcon,
  Download
} from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"
import { formatFileSize } from "@/lib/s3"
import Image from "next/image"

interface Thread {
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
  forumName: string
}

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

export default function CourseThreadPage() {
  const params = useParams()
  const router = useRouter()
  const { mongoId } = useUser()
  const courseCode = params.courseCode as string
  const threadId = params.threadId as string

  const [thread, setThread] = useState<Thread | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [isSaved, setIsSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [userVote, setUserVote] = useState<"upvote" | "downvote" | null>(null)
  const [userCommentVotes, setUserCommentVotes] = useState<Record<string, "upvote" | "downvote">>({})
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editTitle, setEditTitle] = useState("")
  const [editContent, setEditContent] = useState("")

  // Fetch thread and comments from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)

        // Fetch thread data
        const threadResponse = await fetch(`/api/forum/threads/${threadId}`)
        if (threadResponse.ok) {
          const threadData = await threadResponse.json()
          setThread(threadData)
        }

        // Fetch comments for this thread
        const commentsResponse = await fetch(`/api/forum/threads/${threadId}/comments`)
        if (commentsResponse.ok) {
          const commentsData = await commentsResponse.json()
          setComments(commentsData || [])
        }

        // Fetch user's saved threads to check if this thread is saved
        const userDataResponse = await fetch('/api/user/forum-data')
        if (userDataResponse.ok) {
          const userData = await userDataResponse.json()
          // Check if thread is saved
          if (userData.savedThreads && Array.isArray(userData.savedThreads)) {
            setIsSaved(userData.savedThreads.includes(threadId))
          }
        }

        // TODO: Fetch user's vote for this thread
        setUserVote(null)

      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [threadId])

  const handleVoteThread = async (voteType: "upvote" | "downvote") => {
    if (!thread) return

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
        // Optimistic update
        let newUpvotes = thread.upvotes
        let newDownvotes = thread.downvotes
        let newUserVote = userVote

        if (userVote === voteType) {
          // Remove vote
          if (voteType === "upvote") {
            newUpvotes -= 1
          } else {
            newDownvotes -= 1
          }
          newUserVote = null
        } else {
          // Add or change vote
          if (userVote) {
            if (userVote === "upvote") {
              newUpvotes -= 1
            } else {
              newDownvotes -= 1
            }
          }

          if (voteType === "upvote") {
            newUpvotes += 1
          } else {
            newDownvotes += 1
          }
          newUserVote = voteType
        }

        setThread({ ...thread, upvotes: newUpvotes, downvotes: newDownvotes })
        setUserVote(newUserVote)
      }
    } catch (error) {
      console.error('Error voting on thread:', error)
    }
  }

  const handleVoteComment = async (commentId: string, voteType: "upvote" | "downvote") => {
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
        // Update comment vote optimistically
        setUserCommentVotes(prev => ({
          ...prev,
          [commentId]: prev[commentId] === voteType ? undefined as any : voteType
        }))
      }
    } catch (error) {
      console.error('Error voting on comment:', error)
    }
  }

  const handleCreateComment = async (content: string, parentCommentId?: string) => {
    try {
      const response = await fetch(`/api/forum/threads/${threadId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content,
          parentCommentId,
        }),
      })

      if (response.ok) {
        const newComment = await response.json()
        setComments(prev => [...prev, newComment])

        // Update comment count
        if (thread) {
          setThread({ ...thread, commentCount: thread.commentCount + 1 })
        }
        toast.success("Comment posted!")
      } else {
        const errorData = await response.json()
        toast.error(errorData.error || "Failed to post comment")
      }
    } catch (error) {
      console.error('Error creating comment:', error)
      toast.error("Failed to post comment")
    }
  }

  const handleEditComment = async (commentId: string, content: string) => {
    try {
      const response = await fetch(`/api/forum/comments/${commentId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content }),
      })

      if (response.ok) {
        const updatedComment = await response.json()
        setComments(prev => prev.map(c => c._id === commentId ? { ...c, content } : c))
        toast.success("Comment updated!")
      } else {
        const errorData = await response.json()
        toast.error(errorData.error || "Failed to update comment")
      }
    } catch (error) {
      console.error('Error editing comment:', error)
      toast.error("Failed to update comment")
    }
  }

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm("Are you sure you want to delete this comment?")) {
      return
    }

    try {
      const response = await fetch(`/api/forum/comments/${commentId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setComments(prev => prev.filter(c => c._id !== commentId))
        if (thread) {
          setThread({ ...thread, commentCount: thread.commentCount - 1 })
        }
        toast.success("Comment deleted!")
      } else {
        toast.error("Failed to delete comment")
      }
    } catch (error) {
      console.error('Error deleting comment:', error)
      toast.error("Failed to delete comment")
    }
  }

  const handleSaveThread = async () => {
    try {
      const method = isSaved ? 'DELETE' : 'POST'
      const response = await fetch(`/api/forum/threads/${threadId}/save`, {
        method,
      })

      if (response.ok) {
        setIsSaved(!isSaved)
        toast.success(isSaved ? "Thread removed from saved" : "Thread saved!")
      } else {
        toast.error("Failed to save thread")
      }
    } catch (error) {
      console.error('Error saving/unsaving thread:', error)
      toast.error("Failed to save thread")
    }
  }

  const handleShareThread = async () => {
    const baseUrl = process.env.NEXT_PUBLIC_URL || window.location.origin
    const url = `${baseUrl}/forum/courses/${courseCode}/threads/${threadId}`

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

  const handleEditThread = () => {
    if (!thread) return
    setEditTitle(thread.title)
    setEditContent(thread.content)
    setIsEditDialogOpen(true)
  }

  const handleSaveEdit = async () => {
    if (!thread) return

    try {
      const response = await fetch(`/api/forum/threads/${threadId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: editTitle,
          content: editContent,
        }),
      })

      if (response.ok) {
        const updatedThread = await response.json()
        setThread({ ...thread, title: editTitle, content: editContent })
        setIsEditDialogOpen(false)
        toast.success("Thread updated!")
      } else {
        const errorData = await response.json()
        toast.error(errorData.error || "Failed to update thread")
      }
    } catch (error) {
      console.error('Error editing thread:', error)
      toast.error("Failed to update thread")
    }
  }

  const handleDeleteThread = async () => {
    if (!confirm("Are you sure you want to delete this thread?")) {
      return
    }

    try {
      const response = await fetch(`/api/forum/threads/${threadId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast.success("Thread deleted!")
        router.push(`/forum/courses/${courseCode}`)
      } else {
        toast.error("Failed to delete thread")
      }
    } catch (error) {
      console.error('Error deleting thread:', error)
      toast.error("Failed to delete thread")
    }
  }

  const formatDate = (date: string | Date) => {
    try {
      const dateObj = new Date(date)
      return dateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    } catch {
      return "Unknown date"
    }
  }

  const typeColors = {
    discussion: "bg-primary/10 text-primary",
    notes: "bg-secondary/10 text-secondary-foreground",
    question: "bg-accent text-accent-foreground",
    review: "bg-muted text-muted-foreground"
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="bg-muted rounded-lg h-64"></div>
        </div>
        <div className="animate-pulse">
          <div className="bg-muted rounded-lg h-48"></div>
        </div>
      </div>
    )
  }

  if (!thread) {
    return (
      <div className="text-center py-12">
        <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <p className="text-muted-foreground mb-2">Thread not found</p>
        <Link href={`/forum/courses/${courseCode}`}>
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Course Forum
          </Button>
        </Link>
      </div>
    )
  }

  const isAuthor = mongoId === thread.authorId

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Link href={`/forum/courses/${courseCode}`}>
        <Button variant="ghost" className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to {thread.forumId}
        </Button>
      </Link>

      {/* Thread Content */}
      <Card>
        <CardHeader>
          <div className="flex gap-3">
            {/* Vote buttons */}
            <div className="flex-shrink-0">
              <VoteButtons
                targetId={thread._id}
                targetType="thread"
                initialUpvotes={thread.upvotes}
                initialDownvotes={thread.downvotes}
                userVote={userVote}
                onVote={handleVoteThread}
                vertical={true}
              />
            </div>

            {/* Thread content */}
            <div className="flex-1 min-w-0">
              {/* Thread type and tags */}
              <div className="flex items-center gap-2 mb-3">
                <Badge className={typeColors[thread.type]}>
                  {thread.type}
                </Badge>
                {thread.tags?.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
                {thread.attachments && thread.attachments.length > 0 && (
                  <Paperclip className="h-3 w-3 text-muted-foreground" />
                )}
              </div>

              {/* Title */}
              <h1 className="text-2xl font-bold text-foreground mb-3">
                {thread.title}
              </h1>

              {/* Metadata */}
              <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                <div className="flex items-center gap-4">
                  <span>by {thread.authorName}</span>
                  <span>{formatDate(thread.createdAt)}</span>
                  <div className="flex items-center gap-1">
                    <BookOpen className="h-3 w-3" />
                    <Link
                      href={`/forum/courses/${thread.forumId}`}
                      className="hover:text-primary"
                    >
                      {thread.forumId}
                    </Link>
                  </div>
                </div>

                <div className="flex items-center gap-4">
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
            <div className="flex-shrink-0 flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSaveThread}
                className={`h-8 w-8 p-0 ${isSaved ? 'text-primary' : 'text-muted-foreground'}`}
              >
                {isSaved ? (
                  <BookmarkCheck className="h-4 w-4" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleShareThread}
                className="h-8 w-8 p-0 text-muted-foreground"
              >
                <Share2 className="h-4 w-4" />
              </Button>
              {isAuthor && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={handleEditThread}>
                      <Edit2 className="h-4 w-4 mr-2" />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleDeleteThread} className="text-destructive">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Thread content */}
          <div className="prose prose-sm max-w-none text-foreground whitespace-pre-wrap mb-6">
            {thread.content}
          </div>

          {/* Attachments section */}
          {thread.attachments && thread.attachments.length > 0 && (
            <div className="mt-6 pt-6 border-t">
              <div className="flex items-center gap-2 mb-4">
                <Paperclip className="h-4 w-4 text-muted-foreground" />
                <h3 className="font-semibold text-foreground">
                  Attachments ({thread.attachments.length})
                </h3>
              </div>

              <div className="grid gap-4">
                {thread.attachments.map((attachment, index) => {
                  const isImage = attachment.fileType?.startsWith("image/")

                  return (
                    <div key={index} className="border rounded-lg overflow-hidden">
                      {isImage ? (
                        <div className="bg-muted/30">
                          <div className="relative aspect-video max-h-96 w-full">
                            <Image
                              src={attachment.fileUrl}
                              alt={attachment.filename}
                              fill
                              className="object-contain"
                              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 1200px"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="bg-muted/30 p-12 flex items-center justify-center">
                          <FileText className="h-16 w-16 text-muted-foreground" />
                        </div>
                      )}

                      <div className="p-3 bg-background flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          {isImage ? (
                            <ImageIcon className="h-4 w-4 text-primary flex-shrink-0" />
                          ) : (
                            <FileText className="h-4 w-4 text-primary flex-shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                              {attachment.filename}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatFileSize(attachment.fileSize)}
                            </p>
                          </div>
                        </div>

                        <a
                          href={attachment.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={attachment.filename}
                        >
                          <Button variant="outline" size="sm" className="flex items-center gap-2">
                            <Download className="h-4 w-4" />
                            Download
                          </Button>
                        </a>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Separator />

      {/* Comments Section */}
      <CommentSection
        comments={comments}
        currentUserId={mongoId || undefined}
        userVotes={userCommentVotes}
        onCreateComment={handleCreateComment}
        onVoteComment={handleVoteComment}
        onEditComment={handleEditComment}
        onDeleteComment={handleDeleteComment}
      />

      {/* Edit Thread Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Thread</DialogTitle>
            <DialogDescription>
              Make changes to your thread. Click save when you're done.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Thread title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content">Content</Label>
              <Textarea
                id="content"
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                placeholder="Thread content"
                rows={10}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}