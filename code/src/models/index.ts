// Export all models for easy importing
export { default as User } from './user.models';
export { default as Course } from './course.models';
export { default as Professor } from './professor.models';
export { default as Thread } from './thread.models';
export { default as Comment } from './comment.models';
export { default as Vote } from './vote.models';
export { default as Timetable } from './timetable.models';
export { default as TimetableGroup } from './timetableGroup.models';
export { default as Rating } from './rating.models';

// Export types for TypeScript
export type { IUser } from './user.models';
export type { ICourse } from './course.models';
export type { IProfessor } from './professor.models';
export type { IThread } from './thread.models';
export type { IComment } from './comment.models';
export type { IVote } from './vote.models';
export type { ITimetable } from './timetable.models';
export type { ITimetableGroup } from './timetableGroup.models';
export type { IRating } from './rating.models';