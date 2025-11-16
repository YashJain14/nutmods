import mongoose, { Document, Schema } from 'mongoose';

interface ICourseClass {
  type: string; // "LEC/STUDIO", "TUT", "LAB"
  group: string; // "SCL4", "TEL1"
  day: string; // "THU", "TUE"
  time: string; // "0930-1120"
  venue: string; // "LT7", "TR+32", "ONLINE"
  weeks: string; // "Teaching Wk1-9,11-13"
}

interface ICourseIndex {
  indexNumber: string; // "10723"
  classes: ICourseClass[];
}

interface ICourseRating {
  difficulty: number; // 1-5 stars
  workload: number; // 1-5 stars
  overall: number; // 1-5 stars
  totalRatings: number;
}

export interface ICourse extends Document {
  code: string;
  name: string;
  au: number;
  year: number;
  prerequisites: string[];
  remark?: string;
  school: string;
  memberCount: number;
  rating: ICourseRating;
  indexes: ICourseIndex[];
  createdAt: Date;
  updatedAt: Date;
}

const CourseClassSchema = new Schema<ICourseClass>({
  type: { type: String, required: true },
  group: { type: String, required: true },
  day: { type: String, required: true },
  time: { type: String, required: true },
  venue: { type: String, required: true },
  weeks: { type: String, required: true }
});

const CourseIndexSchema = new Schema<ICourseIndex>({
  indexNumber: { type: String, required: true },
  classes: [CourseClassSchema]
});

const CourseRatingSchema = new Schema<ICourseRating>({
  difficulty: { type: Number, default: 0, min: 0, max: 5 },
  workload: { type: Number, default: 0, min: 0, max: 5 },
  overall: { type: Number, default: 0, min: 0, max: 5 },
  totalRatings: { type: Number, default: 0 }
});

const CourseSchema = new Schema<ICourse>({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  au: { type: Number, required: true },
  year: { type: Number, required: true },
  prerequisites: [{ type: String }],
  remark: { type: String },
  school: { type: String, required: true },
  memberCount: { type: Number, default: 0 },
  rating: { type: CourseRatingSchema, default: () => ({}) },
  indexes: [CourseIndexSchema]
}, {
  timestamps: true
});

// Indexes

CourseSchema.index({ school: 1 });

const Course = mongoose.models.Course || mongoose.model<ICourse>('Course', CourseSchema);

export default Course;