// src/components/forum/RateCourseDialog.tsx

"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Star, BookOpen } from "lucide-react"
import { toast } from "sonner"

interface RateCourseDialogProps {
  courseCode: string
  courseName: string
  onRatingSubmitted?: () => void
}

export function RateCourseDialog({ 
  courseCode, 
  courseName, 
  onRatingSubmitted 
}: RateCourseDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    difficulty: 0,
    workload: 0,
    overall: 0,
    review: "",
    semester: ""
  })

  const currentYear = new Date().getFullYear()
  const semesters = [
    `AY${currentYear}-${(currentYear + 1).toString().slice(-2)} Sem 1`,
    `AY${currentYear}-${(currentYear + 1).toString().slice(-2)} Sem 2`,
    `AY${currentYear - 1}-${currentYear.toString().slice(-2)} Sem 1`,
    `AY${currentYear - 1}-${currentYear.toString().slice(-2)} Sem 2`,
  ]

  const renderStarRating = (
    value: number, 
    onChange: (rating: number) => void,
    label: string
  ) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex items-center gap-1">
        {Array.from({ length: 5 }, (_, i) => (
          <Star
            key={i}
            className={`h-6 w-6 cursor-pointer transition-colors ${
              i < value 
                ? "fill-yellow-400 text-yellow-400" 
                : "text-gray-300 hover:text-yellow-200"
            }`}
            onClick={() => onChange(i + 1)}
          />
        ))}
        <span className="ml-2 text-sm text-muted-foreground">
          {value > 0 ? `${value}/5` : "Not rated"}
        </span>
      </div>
    </div>
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (formData.overall === 0) {
      toast.error("Please provide an overall rating")
      return
    }

    if (!formData.semester) {
      toast.error("Please select a semester")
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`/api/forum/courses/${courseCode}/rate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to submit rating')
      }

      toast.success("Rating submitted successfully!")
      setOpen(false)
      setFormData({
        difficulty: 0,
        workload: 0,
        overall: 0,
        review: "",
        semester: ""
      })
      
      if (onRatingSubmitted) {
        onRatingSubmitted()
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to submit rating")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Star className="h-4 w-4 mr-2" />
          Rate Course
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Rate {courseCode}
          </DialogTitle>
          <DialogDescription>
            Share your experience with {courseName} to help other students.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Overall Rating - Required */}
          <div className="space-y-4">
            {renderStarRating(
              formData.overall,
              (rating) => setFormData(prev => ({ ...prev, overall: rating })),
              "Overall Rating *"
            )}
          </div>

          {/* Optional Ratings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderStarRating(
              formData.difficulty,
              (rating) => setFormData(prev => ({ ...prev, difficulty: rating })),
              "Difficulty (Optional)"
            )}
            
            {renderStarRating(
              formData.workload,
              (rating) => setFormData(prev => ({ ...prev, workload: rating })),
              "Workload (Optional)"
            )}
          </div>

          {/* Semester Selection */}
          <div className="space-y-2">
            <Label htmlFor="semester">Semester Taken *</Label>
            <Select 
              value={formData.semester} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, semester: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select semester" />
              </SelectTrigger>
              <SelectContent>
                {semesters.map((semester) => (
                  <SelectItem key={semester} value={semester}>
                    {semester}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Review Text */}
          <div className="space-y-2">
            <Label htmlFor="review">Review (Optional)</Label>
            <Textarea
              id="review"
              placeholder="Share your thoughts about the course content, teaching style, assignments, etc."
              value={formData.review}
              onChange={(e) => setFormData(prev => ({ ...prev, review: e.target.value }))}
              rows={4}
            />
          </div>

          {/* Submit Button */}
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Submitting..." : "Submit Rating"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}