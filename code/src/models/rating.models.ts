// src/models/rating.models.ts - Updated to support independent professor ratings

import mongoose, { Document, Schema } from 'mongoose';

export interface IRating extends Document {
  userId: mongoose.Types.ObjectId;
  courseCode?: string; // Now optional - for course ratings only
  professorId?: mongoose.Types.ObjectId; // For professor ratings
  
  // Ratings (1-5 scale)
  difficulty?: number; // Course-specific
  workload?: number; // Course-specific
  teaching?: number; // Professor-specific
  helpfulness?: number; // Professor-specific
  overall: number; // Required for both
  
  // Optional review text
  review?: string;
  semester: string; // "AY2024-25 Sem 1"
  
  createdAt: Date;
  updatedAt: Date;
}

const RatingSchema = new Schema<IRating>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  courseCode: { type: String, ref: 'Course' }, // No longer required
  professorId: { type: Schema.Types.ObjectId, ref: 'Professor' },
  
  difficulty: { type: Number, min: 1, max: 5 },
  workload: { type: Number, min: 1, max: 5 },
  teaching: { type: Number, min: 1, max: 5 },
  helpfulness: { type: Number, min: 1, max: 5 },
  overall: { type: Number, min: 1, max: 5, required: true },
  
  review: { type: String },
  semester: { type: String, required: true }
}, {
  timestamps: true
});

// Updated indexes to handle both course and professor ratings
RatingSchema.index({ userId: 1, courseCode: 1 }, { 
  unique: true, 
  partialFilterExpression: { courseCode: { $exists: true } } 
}); // Unique constraint for course ratings

RatingSchema.index({ userId: 1, professorId: 1 }, { 
  unique: true, 
  partialFilterExpression: { professorId: { $exists: true } } 
}); // Unique constraint for professor ratings

RatingSchema.index({ courseCode: 1 });
RatingSchema.index({ professorId: 1 });

// Validation: Ensure either courseCode or professorId exists
RatingSchema.pre('save', function(next) {
  if (!this.courseCode && !this.professorId) {
    next(new Error('Either courseCode or professorId must be provided'));
  } else {
    next();
  }
});

const Rating = mongoose.models.Rating || mongoose.model<IRating>('Rating', RatingSchema);

export default Rating;