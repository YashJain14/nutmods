import connectDB from '@/lib/database';
import { Thread, Comment, Vote, Course, Professor, User, Rating } from '@/models';
import mongoose from 'mongoose';
import { moderateThread, moderateContent } from '@/lib/moderation';

// THREAD ACTIONS
export async function createThread(clerkId: string, data: {
  title: string;
  content: string;
  forumType: 'course' | 'professor';
  forumId: string;
  type: 'discussion' | 'notes' | 'question' | 'review';
  tags?: string[];
  attachments?: any[];
}) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    // Moderate content before posting
    const moderationResult = await moderateThread(data.title, data.content);
    if (moderationResult.status === 'rejected') {
      throw new Error(moderationResult.reason || 'Content violates community guidelines');
    }

    // Get forum name for denormalization
    let forumName = '';
    if (data.forumType === 'course') {
      const course = await Course.findOne({ code: data.forumId });
      forumName = course?.name || '';
    } else {
      const professor = await Professor.findById(data.forumId);
      forumName = professor?.name || '';
    }

    const thread = await Thread.create({
      ...data,
      authorId: user._id,
      authorName: user.name,
      forumName,
    });

    return { success: true, data: thread };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getThreads(params: {
  forumType?: 'course' | 'professor';
  forumId?: string;
  type?: string;
  sortBy?: 'recent' | 'popular';
  page?: number;
  limit?: number;
}) {
  try {
    await connectDB();
    
    const { forumType, forumId, type, sortBy = 'recent', page = 1, limit = 20 } = params;
    
    let query: any = { isHidden: false };
    if (forumType && forumId) {
      query.forumType = forumType;
      query.forumId = forumId;
    }
    if (type) query.type = type;

    const sortOptions: Record<string, 1 | -1> = sortBy === 'popular' 
      ? { upvotes: -1, createdAt: -1 }
      : { createdAt: -1 };

    const threads = await Thread.find(query)
      .sort(sortOptions)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const total = await Thread.countDocuments(query);

    return { 
      success: true, 
      data: { 
        threads, 
        pagination: { page, limit, total, pages: Math.ceil(total / limit) }
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getThreadById(threadId: string) {
  try {
    await connectDB();
    
    const thread = await Thread.findById(threadId);
    if (!thread) throw new Error('Thread not found');

    // Increment views
    await Thread.findByIdAndUpdate(threadId, { $inc: { views: 1 } });

    return { success: true, data: thread };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateThread(clerkId: string, threadId: string, updates: {
  title?: string;
  content?: string;
  tags?: string[];
}) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    const thread = await Thread.findById(threadId);

    if (!thread) throw new Error('Thread not found');
    if (thread.authorId.toString() !== user?._id.toString()) {
      throw new Error('Not authorized to edit this thread');
    }

    // Moderate content if title or content is being updated
    if (updates.title || updates.content) {
      const titleToCheck = updates.title || thread.title;
      const contentToCheck = updates.content || thread.content;
      const moderationResult = await moderateThread(titleToCheck, contentToCheck);
      if (moderationResult.status === 'rejected') {
        throw new Error(moderationResult.reason || 'Content violates community guidelines');
      }
    }

    const updatedThread = await Thread.findByIdAndUpdate(
      threadId,
      { ...updates, updatedAt: new Date() },
      { new: true }
    );

    return { success: true, data: updatedThread };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteThread(clerkId: string, threadId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    const thread = await Thread.findById(threadId);
    
    if (!thread) throw new Error('Thread not found');
    if (thread.authorId.toString() !== user?._id.toString()) {
      throw new Error('Not authorized to delete this thread');
    }

    await Thread.findByIdAndDelete(threadId);
    await Comment.deleteMany({ threadId });
    await Vote.deleteMany({ targetId: threadId, targetType: 'thread' });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// COMMENT ACTIONS
export async function createComment(clerkId: string, data: {
  content: string;
  threadId: string;
  parentCommentId?: string;
}) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    // Moderate content before posting
    const moderationResult = await moderateContent(data.content);
    if (moderationResult.status === 'rejected') {
      throw new Error(moderationResult.reason || 'Content violates community guidelines');
    }

    const comment = await Comment.create({
      ...data,
      authorId: user._id,
      authorName: user.name,
    });

    // Increment thread comment count
    await Thread.findByIdAndUpdate(data.threadId, { $inc: { commentCount: 1 } });

    return { success: true, data: comment };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getComments(threadId: string) {
  try {
    await connectDB();
    
    const comments = await Comment.find({ 
      threadId, 
      isHidden: false 
    }).sort({ createdAt: 1 }).lean();

    return { success: true, data: comments };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateComment(clerkId: string, commentId: string, content: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    const comment = await Comment.findById(commentId);

    if (!comment) throw new Error('Comment not found');
    if (comment.authorId.toString() !== user?._id.toString()) {
      throw new Error('Not authorized to edit this comment');
    }

    // Moderate content before updating
    const moderationResult = await moderateContent(content);
    if (moderationResult.status === 'rejected') {
      throw new Error(moderationResult.reason || 'Content violates community guidelines');
    }

    const updatedComment = await Comment.findByIdAndUpdate(
      commentId,
      { content, updatedAt: new Date() },
      { new: true }
    );

    return { success: true, data: updatedComment };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteComment(clerkId: string, commentId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    const comment = await Comment.findById(commentId);
    
    if (!comment) throw new Error('Comment not found');
    if (comment.authorId.toString() !== user?._id.toString()) {
      throw new Error('Not authorized to delete this comment');
    }

    await Comment.findByIdAndDelete(commentId);
    await Vote.deleteMany({ targetId: commentId, targetType: 'comment' });
    
    // Decrement thread comment count
    await Thread.findByIdAndUpdate(comment.threadId, { $inc: { commentCount: -1 } });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// VOTING ACTIONS
export async function voteOnTarget(clerkId: string, data: {
  targetId: string;
  targetType: 'thread' | 'comment';
  voteType: 'upvote' | 'downvote';
}) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const { targetId, targetType, voteType } = data;

    // Check if user already voted
    const existingVote = await Vote.findOne({
      userId: user._id,
      targetId,
      targetType,
    });

    const targetModel = targetType === 'thread' ? Thread : Comment;

    if (existingVote) {
      if (existingVote.voteType === voteType) {
        // Remove vote
        await Vote.findByIdAndDelete(existingVote._id);
        const field = voteType === 'upvote' ? 'upvotes' : 'downvotes';
        await targetModel.findByIdAndUpdate(targetId, { $inc: { [field]: -1 } });
      } else {
        // Change vote
        existingVote.voteType = voteType;
        await existingVote.save();
        
        const incField = voteType === 'upvote' ? 'upvotes' : 'downvotes';
        const decField = voteType === 'upvote' ? 'downvotes' : 'upvotes';
        
        await targetModel.findByIdAndUpdate(targetId, {
          $inc: { [incField]: 1, [decField]: -1 }
        });
      }
    } else {
      // Create new vote
      await Vote.create({
        userId: user._id,
        targetId,
        targetType,
        voteType,
      });

      const field = voteType === 'upvote' ? 'upvotes' : 'downvotes';
      await targetModel.findByIdAndUpdate(targetId, { $inc: { [field]: 1 } });
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// COURSE/PROFESSOR ACTIONS
export async function getCourses(params: {
  search?: string;
  school?: string;
  page?: number;
  limit?: number;
}) {
  try {
    await connectDB();
    
    const { search, school, page = 1, limit = 50 } = params;
    
    let query: any = {};
    if (school) query.school = school;
    if (search) {
      query.$or = [
        { code: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } }
      ];
    }

    const courses = await Course.find(query)
      .select('code name au year prerequisites remark school rating memberCount')
      .sort({ code: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

      const total = await Course.countDocuments(query);

      // console.log(JSON.stringify(courses, null, 2));

    return { 
      success: true, 
      data: { 
        courses, 
        pagination: { page, limit, total, pages: Math.ceil(total / limit) }
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getCourseByCode(courseCode: string) {
  try {
    await connectDB();
    
    const course = await Course.findOne({ code: courseCode });
    if (!course) throw new Error('Course not found');

    return { success: true, data: course };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function joinCourse(clerkId: string, courseCode: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    if (!user.joinedCourses.includes(courseCode)) {
      await User.findByIdAndUpdate(user._id, {
        $addToSet: { joinedCourses: courseCode }
      });
      
      await Course.findOneAndUpdate(
        { code: courseCode },
        { $inc: { memberCount: 1 } }
      );
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function leaveCourse(clerkId: string, courseCode: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    await User.findByIdAndUpdate(user._id, {
      $pull: { joinedCourses: courseCode }
    });
    
    await Course.findOneAndUpdate(
      { code: courseCode },
      { $inc: { memberCount: -1 } }
    );

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}






// PROFESSOR ACTIONS
export async function getProfessors(params: {
  search?: string;
  school?: string;
  page?: number;
  limit?: number;
}) {
  try {
    await connectDB();

    const { search, school, page = 1, limit = 50 } = params;

    let query: any = {};
    if (school) query.school = school;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { courses: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    const professors = await Professor.find(query)
      .select('name email school courses rating memberCount')
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const total = await Professor.countDocuments(query);

    return {
      success: true,
      data: {
        professors,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) }
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getProfessorById(professorId: string) {
  try {
    await connectDB();

    const professor = await Professor.findById(professorId);
    if (!professor) throw new Error('Professor not found');

    return { success: true, data: professor };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function followProfessor(clerkId: string, professorId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    if (!user.joinedProfessors.includes(professorId)) {
      await User.findByIdAndUpdate(user._id, {
        $addToSet: { joinedProfessors: professorId }
      });

      await Professor.findByIdAndUpdate(professorId, {
        $inc: { memberCount: 1 }
      });
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function unfollowProfessor(clerkId: string, professorId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    await User.findByIdAndUpdate(user._id, {
      $pull: { joinedProfessors: professorId }
    });

    await Professor.findByIdAndUpdate(professorId, {
      $inc: { memberCount: -1 }
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// USER SAVED THREADS
export async function saveThread(clerkId: string, threadId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    if (!user.savedThreads.includes(threadId)) {
      await User.findByIdAndUpdate(user._id, {
        $addToSet: { savedThreads: threadId }
      });
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function unsaveThread(clerkId: string, threadId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    await User.findByIdAndUpdate(user._id, {
      $pull: { savedThreads: threadId }
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getUserVotes(clerkId: string, targetIds: string[]) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const votes = await Vote.find({
      userId: user._id,
      targetId: { $in: targetIds }
    }).lean();

    const voteMap: Record<string, "upvote" | "downvote"> = {};
    votes.forEach(vote => {
      voteMap[vote.targetId.toString()] = vote.voteType;
    });

    return { success: true, data: voteMap };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getUserData(clerkId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId })
      .select('joinedCourses joinedProfessors savedThreads')
      .lean();

    if (!user) throw new Error('User not found');

    return { success: true, data: user };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// USER PROFILE DATA
export async function getUserThreads(clerkId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const threads = await Thread.find({ authorId: user._id })
      .sort({ createdAt: -1 })
      .lean();

    return { success: true, data: { threads } };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getUserComments(clerkId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const comments = await Comment.find({ authorId: user._id })
      .sort({ createdAt: -1 })
      .lean();

    // Get thread titles for context
    const threadIds = comments.map(comment => comment.threadId);
    const threads = await Thread.find({ _id: { $in: threadIds } })
      .select('_id title')
      .lean();

    const threadMap = threads.reduce((map, thread) => {
      map[(thread._id as any).toString()] = thread.title;
      return map;
    }, {} as Record<string, string>);

    const commentsWithThreadTitles = comments.map(comment => ({
      ...comment,
      threadTitle: threadMap[(comment.threadId as any).toString()]
    }));

    return { success: true, data: { comments: commentsWithThreadTitles } };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getUserSavedThreads(clerkId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const threads = await Thread.find({
      _id: { $in: user.savedThreads }
    })
      .sort({ createdAt: -1 })
      .lean();

    return { success: true, data: { threads } };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getUserUpvotes(clerkId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    // Get threads and comments that user has upvoted
    const userVotes = await Vote.find({
      userId: user._id,
      voteType: 'upvote'
    }).lean();

    const threadIds = userVotes
      .filter(vote => vote.targetType === 'thread')
      .map(vote => vote.targetId);

    const commentIds = userVotes
      .filter(vote => vote.targetType === 'comment')
      .map(vote => vote.targetId);

    const [threads, comments] = await Promise.all([
      Thread.find({ _id: { $in: threadIds } }).sort({ createdAt: -1 }).lean(),
      Comment.find({ _id: { $in: commentIds } }).sort({ createdAt: -1 }).lean()
    ]);

    // Get thread titles for comments
    const commentThreadIds = comments.map(comment => comment.threadId);
    const commentThreads = await Thread.find({ _id: { $in: commentThreadIds } })
      .select('_id title')
      .lean();

    const threadMap = commentThreads.reduce((map, thread) => {
      map[(thread._id as any).toString()] = thread.title;
      return map;
    }, {} as Record<string, string>);

    const commentsWithThreadTitles = comments.map(comment => ({
      ...comment,
      threadTitle: threadMap[(comment.threadId as any).toString()]
    }));

    const upvotes = [
      ...threads.map(thread => ({ ...thread, type: 'thread' as const })),
      ...commentsWithThreadTitles.map(comment => ({ ...comment, type: 'comment' as const }))
    ].sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return { success: true, data: { upvotes } };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}


// Add these new functions to your existing src/lib/actions/forum.actions.ts

// NEW: Create professor rating (independent of courses)
export async function createProfessorRating(clerkId: string, data: {
  professorId: string;
  teaching?: number;
  helpfulness?: number;
  overall: number;
  review?: string;
  semester: string;
}) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    // Check if user already rated this professor
    const existingRating = await Rating.findOne({
      userId: user._id,
      professorId: data.professorId
    });

    if (existingRating) {
      // Update existing rating
      const updatedRating = await Rating.findByIdAndUpdate(
        existingRating._id,
        {
          teaching: data.teaching,
          helpfulness: data.helpfulness,
          overall: data.overall,
          review: data.review,
          semester: data.semester,
          updatedAt: new Date()
        },
        { new: true }
      );

      // Update professor rating aggregation
      await updateProfessorRating(data.professorId);

      return { success: true, data: updatedRating };
    } else {
      // Create new rating
      const rating = await Rating.create({
        userId: user._id,
        professorId: data.professorId,
        teaching: data.teaching,
        helpfulness: data.helpfulness,
        overall: data.overall,
        review: data.review,
        semester: data.semester
      });

      // Update professor rating aggregation
      await updateProfessorRating(data.professorId);

      return { success: true, data: rating };
    }
  } catch (error: any) {
    console.error('createProfessorRating error:', error);
    return { success: false, error: error.message };
  }
}

// UPDATED: Create course rating (keep existing functionality)
export async function createCourseRating(clerkId: string, data: {
  courseCode: string;
  difficulty?: number;
  workload?: number;
  overall: number;
  review?: string;
  semester: string;
}) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    // Check if user already rated this course
    const existingRating = await Rating.findOne({
      userId: user._id,
      courseCode: data.courseCode
    });

    if (existingRating) {
      // Update existing rating
      const updatedRating = await Rating.findByIdAndUpdate(
        existingRating._id,
        {
          difficulty: data.difficulty,
          workload: data.workload,
          overall: data.overall,
          review: data.review,
          semester: data.semester,
          updatedAt: new Date()
        },
        { new: true }
      );

      // Update course rating aggregation
      await updateCourseRating(data.courseCode);

      return { success: true, data: updatedRating };
    } else {
      // Create new rating
      const rating = await Rating.create({
        userId: user._id,
        courseCode: data.courseCode,
        difficulty: data.difficulty,
        workload: data.workload,
        overall: data.overall,
        review: data.review,
        semester: data.semester
      });

      // Update course rating aggregation
      await updateCourseRating(data.courseCode);

      return { success: true, data: rating };
    }
  } catch (error: any) {
    console.error('createCourseRating error:', error);
    return { success: false, error: error.message };
  }
}

// UPDATED: Update professor rating aggregation (for professor-only ratings)
async function updateProfessorRating(professorId: string) {
  try {
    const ratings = await Rating.find({ professorId });
    
    if (ratings.length > 0) {
      const teachingRatings = ratings.filter(r => r.teaching).map(r => r.teaching);
      const helpfulnessRatings = ratings.filter(r => r.helpfulness).map(r => r.helpfulness);
      const overallRatings = ratings.map(r => r.overall);

      const avg = {
        teaching: teachingRatings.length > 0 
          ? teachingRatings.reduce((sum, r) => sum + r, 0) / teachingRatings.length 
          : 0,
        helpfulness: helpfulnessRatings.length > 0 
          ? helpfulnessRatings.reduce((sum, r) => sum + r, 0) / helpfulnessRatings.length 
          : 0,
        overall: overallRatings.reduce((sum, r) => sum + r, 0) / overallRatings.length,
        totalRatings: ratings.length
      };

      await Professor.findByIdAndUpdate(professorId, { rating: avg });
      console.log(`Updated professor ${professorId} rating:`, avg);
    } else {
      // Reset to default if no ratings
      const defaultRating = {
        teaching: 0,
        helpfulness: 0,
        overall: 0,
        totalRatings: 0
      };
      await Professor.findByIdAndUpdate(professorId, { rating: defaultRating });
    }
  } catch (error) {
    console.error('Error updating professor rating:', error);
  }
}

// UPDATED: Update course rating aggregation (for course-only ratings)
async function updateCourseRating(courseCode: string) {
  try {
    const ratings = await Rating.find({ courseCode });
    
    if (ratings.length > 0) {
      const difficultyRatings = ratings.filter(r => r.difficulty).map(r => r.difficulty);
      const workloadRatings = ratings.filter(r => r.workload).map(r => r.workload);
      const overallRatings = ratings.map(r => r.overall);

      const avg = {
        difficulty: difficultyRatings.length > 0 
          ? difficultyRatings.reduce((sum, r) => sum + r, 0) / difficultyRatings.length 
          : 0,
        workload: workloadRatings.length > 0 
          ? workloadRatings.reduce((sum, r) => sum + r, 0) / workloadRatings.length 
          : 0,
        overall: overallRatings.reduce((sum, r) => sum + r, 0) / overallRatings.length,
        totalRatings: ratings.length
      };

      await Course.findOneAndUpdate(
        { code: courseCode },
        { rating: avg }
      );
      console.log(`Updated course ${courseCode} rating:`, avg);
    } else {
      // Reset to default if no ratings
      const defaultRating = {
        difficulty: 0,
        workload: 0,
        overall: 0,
        totalRatings: 0
      };
      await Course.findOneAndUpdate(
        { code: courseCode },
        { rating: defaultRating }
      );
    }
  } catch (error) {
    console.error('Error updating course rating:', error);
  }
}

// UPDATE: Modify existing createRating function to route to appropriate handler
export async function createRating(clerkId: string, data: {
  courseCode?: string;
  professorId?: string;
  difficulty?: number;
  workload?: number;
  teaching?: number;
  helpfulness?: number;
  overall: number;
  review?: string;
  semester: string;
}) {
  if (data.professorId && !data.courseCode) {
    // Pure professor rating
    return createProfessorRating(clerkId, {
      professorId: data.professorId,
      teaching: data.teaching,
      helpfulness: data.helpfulness,
      overall: data.overall,
      review: data.review,
      semester: data.semester
    });
  } else if (data.courseCode && !data.professorId) {
    // Pure course rating
    return createCourseRating(clerkId, {
      courseCode: data.courseCode,
      difficulty: data.difficulty,
      workload: data.workload,
      overall: data.overall,
      review: data.review,
      semester: data.semester
    });
  } else {
    return { success: false, error: 'Either courseCode or professorId must be provided, but not both' };
  }
}