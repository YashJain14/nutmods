import mongoose, { Document, Schema } from 'mongoose';

interface ITimetableCourse {
  courseCode: string;
  indexNumber: string;
}

export interface ITimetable extends Document {
  name: string;
  semester: string; // "AY2024-25 Sem 1"
  
  // Owner info
  type: 'individual' | 'group';
  ownerId: mongoose.Types.ObjectId; // userId for individual, groupId for group
  
  // Selected courses and indexes
  courses: ITimetableCourse[];
  
  isActive: boolean; // Current active timetable
  createdAt: Date;
  updatedAt: Date;
}

const TimetableCourseSchema = new Schema<ITimetableCourse>({
  courseCode: { type: String, required: true },
  indexNumber: { type: String, required: true }
});

const TimetableSchema = new Schema<ITimetable>({
  name: { type: String, required: true },
  semester: { type: String, required: true },
  
  type: { type: String, enum: ['individual', 'group'], required: true },
  ownerId: { type: Schema.Types.ObjectId, required: true },
  
  courses: [TimetableCourseSchema],
  
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

// Indexes
TimetableSchema.index({ ownerId: 1, type: 1 });
TimetableSchema.index({ semester: 1 });
TimetableSchema.index({ isActive: 1 });

const Timetable = mongoose.models.Timetable || mongoose.model<ITimetable>('Timetable', TimetableSchema);

export default Timetable;