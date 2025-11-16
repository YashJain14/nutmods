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
  BookOpen,
  Users,
  Star,
  Plus,
  ArrowLeft,
  GraduationCap,
  Award
} from "lucide-react"
import Link from "next/link"
import { RateCourseDialog } from "@/components/forum/RateCourseDialog"
import { toast } from "sonner"

interface Course {
  _id: string
  code: string
  name: string
  au: number
  year: number
  school: string
  memberCount: number
  rating: {
    difficulty: number
    workload: number
    overall: number
    totalRatings: number
  }
  prerequisites: string[]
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

export default function CourseForumPage() {
  const params = useParams()
  const router = useRouter()
  const { mongoId } = useUser()
  const courseCode = params.courseCode as string

  const [course, setCourse] = useState<Course | null>(null)
  const [threads, setThreads] = useState<Thread[]>([])
  const [isJoined, setIsJoined] = useState(false)
  const [loading, setLoading] = useState(true)
  const [savedThreadIds, setSavedThreadIds] = useState<string[]>([])
  const [userVotes, setUserVotes] = useState<Record<string, "upvote" | "downvote">>({})

  // Fetch course and threads from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)

        // Fetch course data
        const courseResponse = await fetch(`/api/forum/courses/${courseCode}`)
        if (courseResponse.ok) {
          const courseData = await courseResponse.json()
          setCourse(courseData)
        }

        // Fetch threads for this course
        const threadsResponse = await fetch(`/api/forum/threads?forumType=course&forumId=${courseCode.toUpperCase()}`)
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

        // TODO: Check if user is joined to course
        setIsJoined(true) // For now, assume user is joined

      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [courseCode])

  const handleJoinCourse = async () => {
    try {
      const response = await fetch(`/api/forum/courses/${courseCode}/join`, {
        method: 'POST',
      })

      if (response.ok) {
        setIsJoined(true)
        // Update member count optimistically
        if (course) {
          setCourse({ ...course, memberCount: course.memberCount + 1 })
        }
      }
    } catch (error) {
      console.error('Error joining course:', error)
    }
  }

  const handleLeaveCourse = async () => {
    try {
      const response = await fetch(`/api/forum/courses/${courseCode}/join`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setIsJoined(false)
        if (course) {
          setCourse({ ...course, memberCount: course.memberCount - 1 })
        }
      }
    } catch (error) {
      console.error('Error leaving course:', error)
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
          forumType: 'course',
          forumId: courseCode.toUpperCase(),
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
        // Optionally update local state for immediate feedback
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
      // Refetch course data to get updated ratings
      const courseResponse = await fetch(`/api/forum/courses/${courseCode}`)
      if (courseResponse.ok) {
        const courseData = await courseResponse.json()
        setCourse(courseData)
      }
    } catch (error) {
      console.error('Error refreshing course data:', error)
    }
  }


  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-3 w-3 ${
          i < Math.floor(rating) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
        }`}
      />
    ))
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="bg-gray-200 rounded-lg h-48"></div>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-200 rounded-lg h-32"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="text-center py-12">
        <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <p className="text-muted-foreground mb-2">Course not found</p>
        <Link href="/forum/courses">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Courses
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Link href="/forum/courses">
        <Button variant="ghost" className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Courses
        </Button>
      </Link>

      {/* Course Header */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <BookOpen className="h-6 w-6 text-primary" />
                <CardTitle className="text-2xl text-primary">
                  {course.code}
                </CardTitle>
              </div>
              <h2 className="text-xl font-semibold text-foreground mb-3">
                {course.name}
              </h2>

              {/* Course Details */}
              <div className="flex flex-wrap items-center gap-4 mb-4">
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Award className="h-4 w-4" />
                  <span>{course.au} AUs</span>
                </div>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <GraduationCap className="h-4 w-4" />
                  <span>Year {course.year}</span>
                </div>
                <Badge variant="secondary">{course.school}</Badge>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span>{course.memberCount} members</span>
                </div>
              </div>

              {/* Prerequisites */}
              {course.prerequisites.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm text-muted-foreground mb-1">Prerequisites:</p>
                  <div className="flex flex-wrap gap-1">
                    {course.prerequisites.map((prereq) => (
                      <Badge key={prereq} variant="outline" className="text-xs">
                        {prereq}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Ratings */}
              {course.rating.totalRatings > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Overall:</span>
                      <div className="flex items-center gap-1">
                        {renderStars(course.rating.overall)}
                      </div>
                      <span className="font-medium">{course.rating.overall.toFixed(1)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Difficulty:</span>
                      <div className="flex items-center gap-1">
                        {renderStars(course.rating.difficulty)}
                      </div>
                      <span className="font-medium">{course.rating.difficulty.toFixed(1)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Workload:</span>
                      <div className="flex items-center gap-1">
                        {renderStars(course.rating.workload)}
                      </div>
                      <span className="font-medium">{course.rating.workload.toFixed(1)}</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Based on {course.rating.totalRatings} reviews
                  </p>
                </div>
              )}
            </div>

            {/* Join/Leave Button */}
            <div className="flex-shrink-0 flex gap-3">
              {/* NEW: Add Rating Button */}
              {isJoined && (
                <RateCourseDialog
                  courseCode={courseCode}
                  courseName={course.name}
                  onRatingSubmitted={handleRatingSubmitted}
                />
              )}
              
              {/* Join/Leave Button */}
              {/* {isJoined ? (
                <Button
                  variant="outline"
                  onClick={handleLeaveCourse}
                  className="text-destructive border-destructive/20 hover:bg-destructive/5"
                >
                  Leave Course
                </Button>
              ) : (
                <Button onClick={handleJoinCourse}>
                  <Plus className="h-4 w-4 mr-2" />
                  Join Course
                </Button>
              )} */}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Forum Content */}
      {isJoined ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <CreateThreadDialog
              forumType="course"
              forumId={courseCode.toUpperCase()}
              forumName={course.name}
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
            <p className="text-muted-foreground mb-2">Join this course to participate in discussions</p>
            <Button onClick={handleJoinCourse}>
              <Plus className="h-4 w-4 mr-2" />
              Join Course
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}