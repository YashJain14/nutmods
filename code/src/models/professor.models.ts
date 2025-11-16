import mongoose, { Document, Schema } from 'mongoose';

interface IProfessorRating {
  teaching: number; // 1-5 stars
  helpfulness: number; // 1-5 stars
  overall: number; // 1-5 stars
  totalRatings: number;
}

export interface IProfessor extends Document {
  name: string;
  email: string;
  school: string;
  courses: string[];
  memberCount: number;
  rating: IProfessorRating;
  createdAt: Date;
  updatedAt: Date;
}

const ProfessorRatingSchema = new Schema<IProfessorRating>({
  teaching: { type: Number, default: 0, min: 0, max: 5 },
  helpfulness: { type: Number, default: 0, min: 0, max: 5 },
  overall: { type: Number, default: 0, min: 0, max: 5 },
  totalRatings: { type: Number, default: 0 }
});

const ProfessorSchema = new Schema<IProfessor>({
  name: { type: String, required: true },
  email: { type: String, required: true },
  school: { type: String, required: true },
  courses: [{ type: String }],
  memberCount: { type: Number, default: 0 },
  rating: { type: ProfessorRatingSchema, default: () => ({}) }
}, {
  timestamps: true
});

// Indexes
ProfessorSchema.index({ name: 1 });
ProfessorSchema.index({ school: 1 });

const Professor = mongoose.models.Professor || mongoose.model<IProfessor>('Professor', ProfessorSchema);

export default Professor;