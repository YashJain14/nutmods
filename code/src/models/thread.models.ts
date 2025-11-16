import mongoose, { Document, Schema } from 'mongoose';

interface IAttachment {
  filename: string;
  fileUrl: string;
  fileType: string; // "pdf", "docx", "image"
  fileSize: number;
}

export interface IThread extends Document {
  title: string;
  content: string;
  authorId: mongoose.Types.ObjectId;
  authorName: string;
  
  // Forum context - either course or professor
  forumType: 'course' | 'professor';
  forumId: string; // course code or professor _id
  forumName: string; // course name or professor name (denormalized)
  
  // Thread type and metadata
  type: 'discussion' | 'notes' | 'question' | 'review';
  tags: string[];
  
  // File upload for notes
  attachments: IAttachment[];
  
  // Engagement metrics
  upvotes: number;
  downvotes: number;
  commentCount: number;
  views: number;
  
  // Moderation
  isModerated: boolean;
  isHidden: boolean;
  
  createdAt: Date;
  updatedAt: Date;
}

const AttachmentSchema = new Schema<IAttachment>({
  filename: { type: String, required: true },
  fileUrl: { type: String, required: true },
  fileType: { type: String, required: true },
  fileSize: { type: Number, required: true }
});

const ThreadSchema = new Schema<IThread>({
  title: { type: String, required: true },
  content: { type: String, required: true },
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  authorName: { type: String, required: true },
  
  forumType: { type: String, enum: ['course', 'professor'], required: true },
  forumId: { type: String, required: true },
  forumName: { type: String, required: true },
  
  type: { type: String, enum: ['discussion', 'notes', 'question', 'review'], required: true },
  tags: [{ type: String }],
  
  attachments: [AttachmentSchema],
  
  upvotes: { type: Number, default: 0 },
  downvotes: { type: Number, default: 0 },
  commentCount: { type: Number, default: 0 },
  views: { type: Number, default: 0 },
  
  isModerated: { type: Boolean, default: false },
  isHidden: { type: Boolean, default: false }
}, {
  timestamps: true
});

// Indexes
ThreadSchema.index({ forumType: 1, forumId: 1 });
ThreadSchema.index({ authorId: 1 });
ThreadSchema.index({ createdAt: -1 });
ThreadSchema.index({ upvotes: -1 });

const Thread = mongoose.models.Thread || mongoose.model<IThread>('Thread', ThreadSchema);

export default Thread;