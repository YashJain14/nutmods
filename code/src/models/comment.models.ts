import mongoose, { Document, Schema } from 'mongoose';

export interface IComment extends Document {
  content: string;
  authorId: mongoose.Types.ObjectId;
  authorName: string;
  threadId: mongoose.Types.ObjectId;
  
  // Nested comments support
  parentCommentId?: mongoose.Types.ObjectId;
  
  // Engagement
  upvotes: number;
  downvotes: number;
  
  // Moderation
  isModerated: boolean;
  isHidden: boolean;
  
  createdAt: Date;
  updatedAt: Date;
}

const CommentSchema = new Schema<IComment>({
  content: { type: String, required: true },
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  authorName: { type: String, required: true },
  threadId: { type: Schema.Types.ObjectId, ref: 'Thread', required: true },
  
  parentCommentId: { type: Schema.Types.ObjectId, ref: 'Comment' },
  
  upvotes: { type: Number, default: 0 },
  downvotes: { type: Number, default: 0 },
  
  isModerated: { type: Boolean, default: false },
  isHidden: { type: Boolean, default: false }
}, {
  timestamps: true
});

// Indexes
CommentSchema.index({ threadId: 1 });
CommentSchema.index({ authorId: 1 });
CommentSchema.index({ parentCommentId: 1 });

const Comment = mongoose.models.Comment || mongoose.model<IComment>('Comment', CommentSchema);

export default Comment;