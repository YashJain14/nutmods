"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { X, Plus, Paperclip, FileText, Image as ImageIcon, Upload } from "lucide-react"
import { toast } from "sonner"
import { formatFileSize } from "@/lib/s3"

interface CreateThreadDialogProps {
  forumType: "course" | "professor"
  forumId: string
  forumName: string
  onCreateThread?: (threadData: {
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
  }) => Promise<void>
  trigger?: React.ReactNode
}

export function CreateThreadDialog({
  forumType,
  forumId,
  forumName,
  onCreateThread,
  trigger
}: CreateThreadDialogProps) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [content, setContent] = useState("")
  const [type, setType] = useState<"discussion" | "notes" | "question" | "review">("discussion")
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase()
    if (tag && !tags.includes(tag) && tags.length < 5) {
      setTags([...tags, tag])
      setTagInput("")
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove))
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault()
      handleAddTag()
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || [])

    // Validate file types
    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
      "image/webp",
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ]

    const validFiles = selectedFiles.filter(file => {
      if (!allowedTypes.includes(file.type)) {
        toast.error(`${file.name} is not a supported file type`)
        return false
      }
      return true
    })

    // Check total size (80MB max)
    const totalSize = [...files, ...validFiles].reduce((sum, file) => sum + file.size, 0)
    const maxSize = 80 * 1024 * 1024 // 80MB

    if (totalSize > maxSize) {
      toast.error("Total file size exceeds 80MB limit")
      return
    }

    setFiles([...files, ...validFiles])

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleRemoveFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!title.trim() || !content.trim() || isSubmitting || isUploading) {
      return
    }

    setIsSubmitting(true)

    try {
      let uploadedFiles: Array<{
        filename: string
        fileUrl: string
        fileType: string
        fileSize: number
      }> = []

      // Upload files if any
      if (files.length > 0) {
        setIsUploading(true)
        const formData = new FormData()
        files.forEach(file => {
          formData.append("files", file)
        })

        const uploadResponse = await fetch("/api/upload", {
          method: "POST",
          body: formData
        })

        if (!uploadResponse.ok) {
          const error = await uploadResponse.json()
          throw new Error(error.error || "Failed to upload files")
        }

        const uploadResult = await uploadResponse.json()
        uploadedFiles = uploadResult.files
        setIsUploading(false)
      }

      if (onCreateThread) {
        await onCreateThread({
          title: title.trim(),
          content: content.trim(),
          type,
          tags,
          attachments: uploadedFiles
        })
      }

      // Reset form
      setTitle("")
      setContent("")
      setType("discussion")
      setTags([])
      setTagInput("")
      setFiles([])
      setOpen(false)
    } catch (error: any) {
      console.error("Error creating thread:", error)
      toast.error(error.message || "Failed to create thread")
      setIsUploading(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const defaultTrigger = (
    <Button className="flex items-center gap-2">
      <Plus className="h-4 w-4" />
      Create Thread
    </Button>
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>

      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Create New Thread in {forumName}
          </DialogTitle>
          <DialogDescription>
            Share your thoughts, questions, or knowledge with the {forumType} community.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Thread Type */}
          <div className="space-y-2">
            <Label htmlFor="type">Type</Label>
            <Select value={type} onValueChange={(value: any) => setType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="discussion">Discussion</SelectItem>
                <SelectItem value="question">Question</SelectItem>
                <SelectItem value="notes">Notes</SelectItem>
                <SelectItem value="review">Review</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a descriptive title..."
              maxLength={200}
              required
            />
            <div className="text-xs text-muted-foreground text-right">
              {title.length}/200
            </div>
          </div>

          {/* Content */}
          <div className="space-y-2">
            <Label htmlFor="content">Content</Label>
            <Textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share your thoughts, questions, or knowledge..."
              className="min-h-[120px]"
              maxLength={5000}
              required
            />
            <div className="text-xs text-muted-foreground text-right">
              {content.length}/5000
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label htmlFor="tags">Tags (optional)</Label>
            <div className="flex gap-2">
              <Input
                id="tags"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Add tags (press Enter or comma to add)..."
                maxLength={20}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddTag}
                disabled={!tagInput.trim() || tags.length >= 5}
              >
                Add
              </Button>
            </div>

            {/* Display tags */}
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                    {tag}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-auto p-0 hover:bg-transparent"
                      onClick={() => handleRemoveTag(tag)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            )}

            <div className="text-xs text-muted-foreground">
              Maximum 5 tags. Use tags to help others find your post.
            </div>
          </div>

          {/* Attachments */}
          <div className="space-y-2">
            <Label>Attachments (optional)</Label>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.pdf,.docx"
              onChange={handleFileSelect}
              className="hidden"
            />
            <div
              className="border-2 border-dashed border-muted rounded-lg p-4 text-center text-sm text-muted-foreground cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-6 w-6 mx-auto mb-2" />
              <p>Click to upload files</p>
              <p className="text-xs mt-1">Maximum 80MB total. Supported: PDF, DOCX, and images</p>
            </div>

            {/* Display selected files */}
            {files.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-medium">
                  Selected Files ({files.length}) - {formatFileSize(files.reduce((sum, f) => sum + f.size, 0))}
                </div>
                {files.map((file, index) => {
                  const isImage = file.type.startsWith("image/")
                  return (
                    <div
                      key={index}
                      className="flex items-center gap-2 p-2 rounded-lg border bg-muted/50"
                    >
                      {isImage ? (
                        <ImageIcon className="h-4 w-4 text-primary" />
                      ) : (
                        <FileText className="h-4 w-4 text-primary" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{file.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(file.size)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveFile(index)}
                        className="h-8 w-8 p-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSubmitting || isUploading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!title.trim() || !content.trim() || isSubmitting || isUploading}
            >
              {isUploading ? "Uploading files..." : isSubmitting ? "Creating..." : "Create Thread"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}