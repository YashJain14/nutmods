"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ChevronUp, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

interface VoteButtonsProps {
  targetId: string
  targetType: "thread" | "comment"
  initialUpvotes: number
  initialDownvotes: number
  userVote?: "upvote" | "downvote" | null
  onVote?: (voteType: "upvote" | "downvote") => Promise<void>
  className?: string
  vertical?: boolean
}

export function VoteButtons({
  targetId: _targetId,
  targetType: _targetType,
  initialUpvotes,
  initialDownvotes,
  userVote,
  onVote,
  className,
  vertical = true
}: VoteButtonsProps) {
  const [upvotes, setUpvotes] = useState(initialUpvotes)
  const [downvotes, setDownvotes] = useState(initialDownvotes)
  const [currentVote, setCurrentVote] = useState<"upvote" | "downvote" | null>(userVote || null)
  const [isLoading, setIsLoading] = useState(false)

  const netScore = upvotes - downvotes

  const handleVote = async (voteType: "upvote" | "downvote") => {
    if (isLoading) return

    setIsLoading(true)

    try {
      // Optimistic update
      let newUpvotes = upvotes
      let newDownvotes = downvotes
      let newCurrentVote = currentVote

      if (currentVote === voteType) {
        // Remove vote
        if (voteType === "upvote") {
          newUpvotes -= 1
        } else {
          newDownvotes -= 1
        }
        newCurrentVote = null
      } else {
        // Add or change vote
        if (currentVote) {
          // Remove previous vote
          if (currentVote === "upvote") {
            newUpvotes -= 1
          } else {
            newDownvotes -= 1
          }
        }

        // Add new vote
        if (voteType === "upvote") {
          newUpvotes += 1
        } else {
          newDownvotes += 1
        }
        newCurrentVote = voteType
      }

      setUpvotes(newUpvotes)
      setDownvotes(newDownvotes)
      setCurrentVote(newCurrentVote)

      if (onVote) {
        await onVote(voteType)
      }
    } catch (error) {
      // Revert on error
      setUpvotes(upvotes)
      setDownvotes(downvotes)
      setCurrentVote(currentVote)
      console.error("Error voting:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={cn(
      "flex items-center",
      vertical ? "flex-col space-y-1" : "flex-row space-x-2",
      className
    )}>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => handleVote("upvote")}
        disabled={isLoading}
        className={cn(
          "p-1 h-6 w-6",
          currentVote === "upvote" && "text-primary bg-accent"
        )}
      >
        <ChevronUp className="h-4 w-4" />
      </Button>

      <span className={cn(
        "text-sm font-medium min-w-[2rem] text-center",
        netScore > 0 ? "text-primary" : netScore < 0 ? "text-secondary" : "text-muted-foreground"
      )}>
        {netScore}
      </span>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => handleVote("downvote")}
        disabled={isLoading}
        className={cn(
          "p-1 h-6 w-6",
          currentVote === "downvote" && "text-secondary bg-accent"
        )}
      >
        <ChevronDown className="h-4 w-4" />
      </Button>
    </div>
  )
}