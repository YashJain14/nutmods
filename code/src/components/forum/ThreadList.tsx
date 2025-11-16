"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ThreadCard } from "./ThreadCard"
import { Search, Filter, SortDesc, Plus } from "lucide-react"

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

interface ThreadListProps {
  threads: Thread[]
  loading?: boolean
  currentUserId?: string
  onCreateThread?: () => void
  onVote?: (threadId: string, voteType: "upvote" | "downvote") => Promise<void>
  onSaveThread?: (threadId: string) => void
  savedThreadIds?: string[]
  userVotes?: Record<string, "upvote" | "downvote">
  onEditThread?: (threadId: string) => void
  onDeleteThread?: (threadId: string) => void
}

type SortOption = "newest" | "oldest" | "popular" | "discussed"
type FilterOption = "all" | "discussion" | "notes" | "question" | "review"

export function ThreadList({
  threads,
  loading = false,
  currentUserId,
  onCreateThread,
  onVote,
  onSaveThread,
  savedThreadIds = [],
  userVotes = {},
  onEditThread,
  onDeleteThread
}: ThreadListProps) {
  const [filteredThreads, setFilteredThreads] = useState<Thread[]>(threads)
  const [searchQuery, setSearchQuery] = useState("")
  const [sortBy, setSortBy] = useState<SortOption>("newest")
  const [filterBy, setFilterBy] = useState<FilterOption>("all")
  const [selectedTags, setSelectedTags] = useState<string[]>([])

  // Get all unique tags from threads (filter out undefined threads)
  const allTags = Array.from(
    new Set(threads.filter(thread => thread).flatMap(thread => thread.tags || []))
  ).sort()

  // Apply filters and sorting
  useEffect(() => {
    // Filter out undefined threads first
    let filtered = threads.filter(thread => thread)

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(thread =>
        thread.title.toLowerCase().includes(query) ||
        thread.content.toLowerCase().includes(query) ||
        thread.authorName.toLowerCase().includes(query)
      )
    }

    // Apply type filter
    if (filterBy !== "all") {
      filtered = filtered.filter(thread => thread.type === filterBy)
    }

    // Apply tag filter
    if (selectedTags.length > 0) {
      filtered = filtered.filter(thread =>
        thread.tags?.some(tag => selectedTags.includes(tag))
      )
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        case "oldest":
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        case "popular":
          return (b.upvotes - b.downvotes) - (a.upvotes - a.downvotes)
        case "discussed":
          return b.commentCount - a.commentCount
        default:
          return 0
      }
    })

    setFilteredThreads(filtered)
  }, [threads, searchQuery, sortBy, filterBy, selectedTags])

  const handleTagToggle = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    )
  }

  const clearFilters = () => {
    setSearchQuery("")
    setSortBy("newest")
    setFilterBy("all")
    setSelectedTags([])
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="animate-pulse">
            <div className="bg-gray-200 rounded-lg h-32"></div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header with search */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search threads..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Filters and sorting */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={filterBy} onValueChange={(value: FilterOption) => setFilterBy(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="discussion">Discussion</SelectItem>
              <SelectItem value="notes">Notes</SelectItem>
              <SelectItem value="question">Question</SelectItem>
              <SelectItem value="review">Review</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <SortDesc className="h-4 w-4 text-muted-foreground" />
          <Select value={sortBy} onValueChange={(value: SortOption) => setSortBy(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="oldest">Oldest</SelectItem>
              <SelectItem value="popular">Popular</SelectItem>
              <SelectItem value="discussed">Most Discussed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {(searchQuery || filterBy !== "all" || selectedTags.length > 0) && (
          <Button variant="outline" size="sm" onClick={clearFilters}>
            Clear Filters
          </Button>
        )}
      </div>

      {/* Tag filters */}
      {allTags.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-muted-foreground">Tags:</span>
          {allTags.map(tag => (
            <Badge
              key={tag}
              variant={selectedTags.includes(tag) ? "default" : "outline"}
              className="cursor-pointer hover:bg-accent"
              onClick={() => handleTagToggle(tag)}
            >
              {tag}
            </Badge>
          ))}
        </div>
      )}

      {/* Thread list */}
      <div className="space-y-4">
        {filteredThreads.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No threads found</p>
            {(searchQuery || filterBy !== "all" || selectedTags.length > 0) && (
              <Button variant="outline" size="sm" onClick={clearFilters} className="mt-2">
                Clear Filters
              </Button>
            )}
          </div>
        ) : (
          filteredThreads.map((thread) => (
            <ThreadCard
              key={thread._id}
              thread={thread}
              currentUserId={currentUserId}
              userVote={userVotes[thread._id]}
              onVote={onVote ? (voteType) => onVote(thread._id, voteType) : undefined}
              onSave={onSaveThread ? () => onSaveThread(thread._id) : undefined}
              isSaved={savedThreadIds.includes(thread._id)}
              onEdit={onEditThread ? () => onEditThread(thread._id) : undefined}
              onDelete={onDeleteThread ? () => onDeleteThread(thread._id) : undefined}
            />
          ))
        )}
      </div>

      {/* Results summary */}
      {filteredThreads.length > 0 && (
        <div className="text-center text-sm text-muted-foreground pt-4 border-t border-border">
          Showing {filteredThreads.length} of {threads.length} threads
        </div>
      )}
    </div>
  )
}