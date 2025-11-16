import mongoose, { Document, Schema } from 'mongoose';

export interface IVote extends Document {
  userId: mongoose.Types.ObjectId;
  targetId: mongoose.Types.ObjectId;
  targetType: 'thread' | 'comment';
  voteType: 'upvote' | 'downvote';
  createdAt: Date;
}

const VoteSchema = new Schema<IVote>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  targetType: { type: String, enum: ['thread', 'comment'], required: true },
  voteType: { type: String, enum: ['upvote', 'downvote'], required: true },
  createdAt: { type: Date, default: Date.now }
});

// Indexes - compound unique index to prevent duplicate votes
VoteSchema.index({ userId: 1, targetId: 1, targetType: 1 }, { unique: true });

const Vote = mongoose.models.Vote || mongoose.model<IVote>('Vote', VoteSchema);

export default Vote;