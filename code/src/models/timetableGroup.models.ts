import mongoose, { Document, Schema } from 'mongoose';

interface IGroupMember {
  userId: mongoose.Types.ObjectId;
  clerkId: string; // Clerk user ID for frontend matching
  username: string;
  courseCodes: string[]; // List of courses this member is taking
  joinedAt: Date;
}

export interface ITimetableGroup extends Document {
  name: string;
  description?: string;
  creatorId: mongoose.Types.ObjectId;
  creatorClerkId: string; // Clerk ID for frontend comparison
  inviteCode: string; // Unique invite code for joining group

  members: IGroupMember[];

  semester: string; // "AY2024-25 Sem 1"
  isPrivate: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const GroupMemberSchema = new Schema<IGroupMember>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  clerkId: { type: String, required: true },
  username: { type: String, required: true },
  courseCodes: { type: [String], default: [] },
  joinedAt: { type: Date, default: Date.now }
});

const TimetableGroupSchema = new Schema<ITimetableGroup>({
  name: { type: String, required: true },
  description: { type: String },
  creatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  creatorClerkId: { type: String, required: true },
  inviteCode: { type: String, required: true, unique: true },

  members: [GroupMemberSchema],

  semester: { type: String, required: true },
  isPrivate: { type: Boolean, default: false }
}, {
  timestamps: true
});

// Indexes
TimetableGroupSchema.index({ creatorId: 1 });
TimetableGroupSchema.index({ 'members.userId': 1 });
TimetableGroupSchema.index({ semester: 1 });
// Note: inviteCode index is automatically created by unique: true constraint

const TimetableGroup = mongoose.models.TimetableGroup || mongoose.model<ITimetableGroup>('TimetableGroup', TimetableGroupSchema);

export default TimetableGroup;