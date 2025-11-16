import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  clerkId: string;
  email: string;
  name: string;
  username: string;
  year?: number;
  major?: string;
  joinedCourses: string[];
  joinedProfessors: mongoose.Types.ObjectId[];
  savedThreads: mongoose.Types.ObjectId[];
  timetableGroups: mongoose.Types.ObjectId[];
  karma: number;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
  clerkId: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  username: { type: String, required: true, unique: true, minlength: 3, maxlength: 20 },
  year: { type: Number, min: 1, max: 4 },
  major: { type: String },
  joinedCourses: [{ type: String }],
  joinedProfessors: [{ type: Schema.Types.ObjectId, ref: 'Professor' }],
  savedThreads: [{ type: Schema.Types.ObjectId, ref: 'Thread' }],
  timetableGroups: [{ type: Schema.Types.ObjectId, ref: 'TimetableGroup' }],
  karma: { type: Number, default: 0 }
}, {
  timestamps: true
});



const User = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);

export default User;