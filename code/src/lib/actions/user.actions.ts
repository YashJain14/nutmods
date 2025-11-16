import connectDB from '@/lib/database';
import { User } from '@/models';

// Utility function to serialize user data for client components
function serializeUser(user: any) {
  if (!user) return null
  return {
    ...user,
    _id: user._id?.toString() || user._id
  }
}

// USER PROFILE ACTIONS
export async function createOrUpdateUser(userData: {
  clerkId: string;
  email: string;
  name: string;
  username: string;
  year?: number;
  major?: string;
}) {
  try {
    console.log('💾 Creating/updating user:', userData.clerkId)
    await connectDB();
    
    const user = await User.findOneAndUpdate(
      { clerkId: userData.clerkId },
      {
        email: userData.email,
        name: userData.name,
        username: userData.username,
        ...(userData.year && { year: userData.year }),
        ...(userData.major && { major: userData.major }),
      },
      { 
        upsert: true, 
        new: true,
        setDefaultsOnInsert: true,
        lean: true
      }
    );

    console.log('✅ User created/updated successfully')
    return { success: true, data: serializeUser(user) };
  } catch (error: any) {
    console.error('❌ Error creating/updating user:', error)
    return { success: false, error: error.message };
  }
}

export async function getCurrentUser(clerkId: string) {
  try {
    console.log('🔍 Getting current user:', clerkId)
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    // Use getUserWithSync to ensure user exists (sync from Clerk if needed)
    const { getUserWithSync } = await import('./user-sync.actions');
    const syncResult = await getUserWithSync(clerkId);
    
    if (!syncResult.success) {
      throw new Error(syncResult.error);
    }

    const user = await User.findOne({ clerkId })
      .populate('timetableGroups', 'name description')
      .lean();

    if (!user) throw new Error('User not found');

    console.log('✅ Current user retrieved:', { 
      id: (user as any)._id, 
      name: (user as any).name, 
      year: (user as any).year, 
      major: (user as any).major 
    })

    return { success: true, data: serializeUser(user) };
  } catch (error: any) {
    console.error('❌ Error getting current user:', error)
    return { success: false, error: error.message };
  }
}

export async function updateUserProfile(clerkId: string, updates: {
  name?: string;
  username?: string;
  year?: number;
  major?: string;
}) {
  try {
    console.log('📝 Updating user profile:', clerkId, updates)
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOneAndUpdate(
      { clerkId },
      { ...updates, updatedAt: new Date() },
      { new: true, lean: true }
    );

    if (!user) throw new Error('User not found');

    console.log('✅ User profile updated successfully')
    return { success: true, data: serializeUser(user) };
  } catch (error: any) {
    console.error('❌ Error updating user profile:', error)
    return { success: false, error: error.message };
  }
}

export async function getUserStats(clerkId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    // Get user's thread and comment counts
    const { Thread, Comment, Rating } = require('@/models');
    
    const [threadCount, commentCount, ratingCount] = await Promise.all([
      Thread.countDocuments({ authorId: user._id }),
      Comment.countDocuments({ authorId: user._id }),
      Rating.countDocuments({ userId: user._id })
    ]);

    const stats = {
      karma: user.karma,
      threadsCreated: threadCount,
      commentsPosted: commentCount,
      ratingsGiven: ratingCount,
      coursesJoined: user.joinedCourses.length,
      groupsJoined: user.timetableGroups.length,
      savedThreads: user.savedThreads.length
    };

    return { success: true, data: stats };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getUserActivity(clerkId: string, page: number = 1, limit: number = 20) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    const { Thread, Comment } = require('@/models');
    
    // Get recent threads and comments
    const [threads, comments] = await Promise.all([
      Thread.find({ authorId: user._id })
        .select('title forumType forumName createdAt upvotes commentCount')
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean(),
      Comment.find({ authorId: user._id })
        .populate('threadId', 'title forumType forumName')
        .select('content threadId createdAt upvotes')
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean()
    ]);

    // Combine and sort by date
    const activity = [
      ...threads.map((t: any) => ({ ...t, type: 'thread' })),
      ...comments.map((c: any) => ({ ...c, type: 'comment' }))
    ].sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
     .slice((page - 1) * limit, page * limit);

    return { success: true, data: activity };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// SAVED THREADS ACTIONS
export async function saveThread(clerkId: string, threadId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOneAndUpdate(
      { clerkId },
      { $addToSet: { savedThreads: threadId } },
      { new: true }
    );

    if (!user) throw new Error('User not found');

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function unsaveThread(clerkId: string, threadId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOneAndUpdate(
      { clerkId },
      { $pull: { savedThreads: threadId } },
      { new: true }
    );

    if (!user) throw new Error('User not found');

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getSavedThreads(clerkId: string, page: number = 1, limit: number = 20) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId })
      .populate({
        path: 'savedThreads',
        options: {
          sort: { createdAt: -1 },
          skip: (page - 1) * limit,
          limit: limit
        },
        select: 'title content forumType forumName type createdAt upvotes commentCount authorName'
      });

    if (!user) throw new Error('User not found');

    const total = user.savedThreads.length;

    return { 
      success: true, 
      data: {
        threads: user.savedThreads,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) }
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// SEARCH USERS
export async function searchUsers(query: string, page: number = 1, limit: number = 20) {
  try {
    await connectDB();
    
    const users = await User.find({
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { username: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } }
      ]
    })
    .select('name username email year major karma createdAt')
    .sort({ karma: -1, createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

    const total = await User.countDocuments({
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { username: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } }
      ]
    });

    return { 
      success: true, 
      data: {
        users,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) }
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}


// DELETE USER ACCOUNT
export async function deleteUserAccount(clerkId: string) {
  try {
    await connectDB();
    if (!clerkId) throw new Error('Unauthorized');

    const user = await User.findOne({ clerkId });
    if (!user) throw new Error('User not found');

    // Delete all user data
    const { Thread, Comment, Vote, Rating, Timetable, TimetableGroup } = require('@/models');
    
    await Promise.all([
      // Delete user's threads and related data
      Thread.deleteMany({ authorId: user._id }),
      Comment.deleteMany({ authorId: user._id }),
      Vote.deleteMany({ userId: user._id }),
      Rating.deleteMany({ userId: user._id }),
      Timetable.deleteMany({ ownerId: user._id, type: 'individual' }),
      
      // Remove user from timetable groups
      TimetableGroup.updateMany(
        { 'members.userId': user._id },
        { $pull: { members: { userId: user._id } } }
      ),
      
      // Delete groups created by user
      TimetableGroup.deleteMany({ creatorId: user._id }),
    ]);

    // Finally delete the user
    await User.findByIdAndDelete(user._id);

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}