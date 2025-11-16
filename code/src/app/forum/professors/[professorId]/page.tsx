"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { useUser } from "@/contexts/UserContext"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ThreadList } from "@/components/forum/ThreadList"
import { CreateThreadDialog } from "@/components/forum/CreateThreadDialog"
import {
  GraduationCap,
  Users,
  Star,
  Plus,
  ArrowLeft,
  Mail,
  BookOpen,
  UserPlus,
  UserMinus
} from "lucide-react"
import Link from "next/link"
import { RateProfessorDialog } from "@/components/forum/RateProfessorDialog"
import { toast } from "sonner"

interface Professor {
  _id: string
  name: string
  email: string
  school: string
  courses: string[]
  memberCount: number
  rating: {
    teaching: number
    helpfulness: number
    overall: number
    totalRatings: number
  }
}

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
}

export default function ProfessorForumPage() {
  const params = useParams()
  const router = useRouter()
  const { mongoId } = useUser()
  const professorId = params.professorId as string

  const [professor, setProfessor] = useState<Professor | null>(null)
  const [threads, setThreads] = useState<Thread[]>([])
  const [isFollowing, setIsFollowing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [savedThreadIds, setSavedThreadIds] = useState<string[]>([])
  const [userVotes, setUserVotes] = useState<Record<string, "upvote" | "downvote">>({})

  // Fetch professor and threads from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)

        // Fetch professor data
        const professorResponse = await fetch(`/api/forum/professors/${professorId}`)
        if (professorResponse.ok) {
          const professorData = await professorResponse.json()
          setProfessor(professorData)
        }

        // Fetch threads for this professor
        const threadsResponse = await fetch(`/api/forum/threads?forumType=professor&forumId=${professorId}`)
        if (threadsResponse.ok) {
          const threadsData = await threadsResponse.json()
          setThreads(threadsData.threads || [])
        }

        // Fetch user's saved threads
        const userDataResponse = await fetch('/api/user/forum-data')
        if (userDataResponse.ok) {
          const userData = await userDataResponse.json()
          if (userData.savedThreads && Array.isArray(userData.savedThreads)) {
            setSavedThreadIds(userData.savedThreads)
          }
        }

        // TODO: Check if user is following this professor
        setIsFollowing(true) // For now, assume user is following

      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [professorId])

  const handleFollowProfessor = async () => {
    try {
      const response = await fetch(`/api/forum/professors/${professorId}/follow`, {
        method: 'POST',
      })

      if (response.ok) {
        setIsFollowing(true)
        // Update member count optimistically
        if (professor) {
          setProfessor({ ...professor, memberCount: professor.memberCount + 1 })
        }
      }
    } catch (error) {
      console.error('Error following professor:', error)
    }
  }

  const handleUnfollowProfessor = async () => {
    try {
      const response = await fetch(`/api/forum/professors/${professorId}/follow`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setIsFollowing(false)
        if (professor) {
          setProfessor({ ...professor, memberCount: professor.memberCount - 1 })
        }
      }
    } catch (error) {
      console.error('Error unfollowing professor:', error)
    }
  }

  const handleCreateThread = async (threadData: {
    title: string
    content: string
    type: "discussion" | "notes" | "question" | "review"
    tags: string[]
    attachments: Array<{
      filename: string
      fileUrl: string
      fileType: string
      fileSize: number
    }>
  }) => {
    try {
      const response = await fetch('/api/forum/threads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...threadData,
          forumType: 'professor',
          forumId: professorId,
        }),
      })

      if (response.ok) {
        const result = await response.json()
        // API returns { success: true, data: thread } format
        const newThread = result.data || result
        if (newThread) {
          setThreads(prev => [newThread, ...prev])
          toast.success("Thread created successfully!")
        } else {
          console.error("No thread data in response:", result)
          toast.error("Failed to create thread")
        }
      } else {
        const errorData = await response.json()
        toast.error(errorData.error || "Failed to create thread")
      }
    } catch (error) {
      console.error('Error creating thread:', error)
      toast.error("Failed to create thread")
    }
  }

  const handleVoteThread = async (threadId: string, voteType: "upvote" | "downvote") => {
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
        // console.log("Vote recorded successfully")
      }
    } catch (error) {
      console.error('Error voting on thread:', error)
    }
  }

  const handleSaveThread = async (threadId: string) => {
    try {
      const isSaved = savedThreadIds.includes(threadId)

      if (isSaved) {
        // Unsave thread
        const response = await fetch(`/api/forum/threads/${threadId}/save`, {
          method: 'DELETE',
        })

        if (response.ok) {
          setSavedThreadIds(prev => prev.filter(id => id !== threadId))
          toast.success("Thread removed from saved")
        }
      } else {
        // Save thread
        const response = await fetch(`/api/forum/threads/${threadId}/save`, {
          method: 'POST',
        })

        if (response.ok) {
          setSavedThreadIds(prev => [...prev, threadId])
          toast.success("Thread saved!")
        }
      }
    } catch (error) {
      console.error('Error saving thread:', error)
      toast.error("Failed to save thread")
    }
  }

  const handleEditThread = async (threadId: string) => {
    // TODO: Implement edit thread dialog
    toast.info("Edit functionality coming soon!")
  }

  const handleDeleteThread = async (threadId: string) => {
    if (!confirm("Are you sure you want to delete this thread?")) {
      return
    }

    try {
      const response = await fetch(`/api/forum/threads/${threadId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setThreads(prev => prev.filter(t => t._id !== threadId))
        toast.success("Thread deleted successfully")
      } else {
        toast.error("Failed to delete thread")
      }
    } catch (error) {
      console.error('Error deleting thread:', error)
      toast.error("Failed to delete thread")
    }
  }

  const handleRatingSubmitted = async () => {
    try {
      // Refetch professor data to get updated ratings
      const professorResponse = await fetch(`/api/forum/professors/${professorId}`)
      if (professorResponse.ok) {
        const professorData = await professorResponse.json()
        setProfessor(professorData)
      }
    } catch (error) {
      console.error('Error refreshing professor data:', error)
    }
  }

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-3 w-3 ${
          i < Math.floor(rating) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
        }`}
      />
    ))
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="bg-muted rounded-lg h-48"></div>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse">
              <div className="bg-muted rounded-lg h-32"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!professor) {
    return (
      <div className="text-center py-12">
        <GraduationCap className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <p className="text-muted-foreground mb-2">Professor not found</p>
        <Link href="/forum/professors">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Professors
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Link href="/forum/professors">
        <Button variant="ghost" className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Professors
        </Button>
      </Link>

      {/* Professor Header */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <GraduationCap className="h-6 w-6 text-primary" />
                <CardTitle className="text-2xl text-primary">
                  {professor.name}
                </CardTitle>
              </div>

              {/* Contact and School */}
              <div className="flex flex-wrap items-center gap-4 mb-4">
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span>{professor.email}</span>
                </div>
                <Badge variant="secondary">{professor.school}</Badge>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span>{professor.memberCount} followers</span>
                </div>
              </div>

              {/* Courses Taught */}
              <div className="mb-4">
                <p className="text-sm text-muted-foreground mb-2">Courses:</p>
                <div className="flex flex-wrap gap-2">
                  {professor.courses.map((course) => (
                    <Link key={course} href={`/forum/courses/${course}`}>
                      <Badge variant="outline" className="cursor-pointer hover:bg-accent">
                        <BookOpen className="h-3 w-3 mr-1" />
                        {course}
                      </Badge>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Ratings */}
              {professor.rating.totalRatings > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-6 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Overall:</span>
                      <div className="flex items-center gap-1">
                        {renderStars(professor.rating.overall)}
                      </div>
                      <span className="font-medium">{professor.rating.overall.toFixed(1)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Teaching:</span>
                      <div className="flex items-center gap-1">
                        {renderStars(professor.rating.teaching)}
                      </div>
                      <span className="font-medium">{professor.rating.teaching.toFixed(1)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Helpfulness:</span>
                      <div className="flex items-center gap-1">
                        {renderStars(professor.rating.helpfulness)}
                      </div>
                      <span className="font-medium">{professor.rating.helpfulness.toFixed(1)}</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Based on {professor.rating.totalRatings} reviews
                  </p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex-shrink-0 flex gap-3">
              {/* NEW: Add Rating Button */}
              {isFollowing && (
                <RateProfessorDialog
                  professorId={professorId}
                  professorName={professor.name}
                  onRatingSubmitted={handleRatingSubmitted}
                />
              )}

              {/* Follow/Unfollow Button */}
              {/* {isFollowing ? (
                <Button
                  variant="outline"
                  onClick={handleUnfollowProfessor}
                  className="text-destructive border-destructive/20 hover:bg-destructive/5"
                >
                  <UserMinus className="h-4 w-4 mr-2" />
                  Unfollow
                </Button>
              ) : (
                <Button onClick={handleFollowProfessor}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Follow
                </Button>
              )} */}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Forum Content */}
      {isFollowing ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <CreateThreadDialog
              forumType="professor"
              forumId={professorId}
              forumName={professor.name}
              onCreateThread={handleCreateThread}
            />
          </div>
          <ThreadList
            threads={threads}
            currentUserId={mongoId || undefined}
            onVote={handleVoteThread}
            onSaveThread={handleSaveThread}
            savedThreadIds={savedThreadIds}
            userVotes={userVotes}
            onEditThread={handleEditThread}
            onDeleteThread={handleDeleteThread}
          />
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-2">Follow this professor to participate in discussions</p>
            <Button onClick={handleFollowProfessor}>
              <UserPlus className="h-4 w-4 mr-2" />
              Follow Professor
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}