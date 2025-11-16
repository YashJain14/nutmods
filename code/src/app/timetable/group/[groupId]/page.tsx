'use client';

import { use, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import  CourseCombobox  from '@/components/timetable/CourseCombobox';
import GroupTimetableGrid from '@/components/timetable/GroupTimetableGrid';
import {
  ArrowLeft,
  Copy,
  Crown,
  RefreshCw,
  Settings,
  Trash2,
  Users,
  X,
  Plus,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { useAuth } from '@clerk/nextjs';

export default function GroupDetailPage({ params }: { params: Promise<{ groupId: string }> }) {
  const resolvedParams = use(params);
  const groupId = resolvedParams.groupId;

  const router = useRouter();
  const { userId } = useAuth();
  const [group, setGroup] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [timetableData, setTimetableData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [editCoursesOpen, setEditCoursesOpen] = useState(false);
  const [courseCodes, setCourseCodes] = useState<string[]>([]);

  useEffect(() => {
    fetchGroup();
  }, [groupId]);

  const fetchGroup = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/timetable/group/${groupId}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch group');
      }

      setGroup(data);

      // Set current user's courses
      // console.log('Looking for current user:', userId, 'in members:', data.members.map((m: any) => ({ clerkId: m.clerkId, username: m.username })));
      const currentMember = data.members.find((m: any) => m.clerkId === userId);
      // console.log('Current member found:', currentMember);
      if (currentMember) {
        setCourseCodes(currentMember.courseCodes || []);
      }
    } catch (error: any) {
      toast.error(error.message);
      router.push('/timetable/group');
    } finally {
      setLoading(false);
    }
  };

  const copyInviteLink = () => {
    const inviteLink = `${window.location.origin}/timetable/group/join?code=${group.inviteCode}`;
    navigator.clipboard.writeText(inviteLink);
    toast.success('Invite link copied to clipboard!');
  };

  const handleRemoveMember = async (memberUserId: string) => {
    if (!confirm('Are you sure you want to remove this member?')) return;

    try {
      const response = await fetch(`/api/timetable/group/${groupId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'removeMember',
          memberUserId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to remove member');
      }

      toast.success('Member removed successfully');
      fetchGroup();
    } catch (error: any) {
      console.error('Remove member error:', error);
      toast.error(error.message || 'Failed to remove member');
    }
  };

  const handleUpdateCourses = async () => {
    const validCourses = courseCodes.filter((c) => c.trim() !== '');

    try {
      const response = await fetch(`/api/timetable/group/${groupId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'updateCourses',
          courseCodes: validCourses,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update courses');
      }

      toast.success('Courses updated successfully');
      setEditCoursesOpen(false);
      fetchGroup();
      // Clear timetable so user regenerates
      setTimetableData(null);
      setError(null);
    } catch (error: any) {
      console.error('Update courses error:', error);
      toast.error(error.message || 'Failed to update courses');
    }
  };

  const handleGenerateTimetables = async () => {
    setGenerating(true);
    setError(null);
    try {
      // console.log('Generating timetables for group:', groupId);
      const response = await fetch(`/api/timetable/group/${groupId}/generate`, {
        method: 'POST',
      });

      // console.log('Generate response status:', response.status);
      const data = await response.json();
      // console.log('Generate response data:', data);

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate timetables');
      }

      if (!data || !data.memberTimetables) {
        throw new Error('Invalid response format from server');
      }

      setTimetableData(data);
      toast.success('Timetables generated successfully!');
    } catch (error: any) {
      console.error('Generation error:', error);
      const errorMessage = error.message || 'Failed to generate timetables';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!confirm('Are you sure you want to delete this group? This cannot be undone.')) return;

    try {
      const response = await fetch(`/api/timetable/group/${groupId}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete group');
      }

      toast.success('Group deleted successfully');
      router.push('/timetable/group');
    } catch (error: any) {
      console.error('Delete group error:', error);
      toast.error(error.message || 'Failed to delete group');
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const getAvatarColor = (userId: string) => {
    const colors = [
      'bg-red-500',
      'bg-blue-500',
      'bg-green-500',
      'bg-yellow-500',
      'bg-purple-500',
      'bg-pink-500',
      'bg-indigo-500',
      'bg-orange-500',
    ];
    const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  if (loading) {
    return (
      <div className="container max-w-6xl py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/3"></div>
          <div className="h-64 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  if (!group) return null;

  const isCreator = group.creatorClerkId === userId;
  const currentMember = group.members.find((m: any) => m.clerkId === userId);
  const myTimetable = timetableData?.memberTimetables.find((mt: any) => mt.userId === userId);

  // console.log('Render - Is Creator:', isCreator, '(', group.creatorClerkId, '===', userId, ')');
  // console.log('Render - Current member:', currentMember);
  // console.log('Render - My timetable:', myTimetable);

  return (
    <div className="container max-w-6xl py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/timetable/group">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold">{group.name}</h1>
              {isCreator && <Crown className="h-6 w-6 text-yellow-500" />}
            </div>
            <p className="text-muted-foreground mt-1">{group.semester}</p>
          </div>
        </div>

        {isCreator && (
          <Button variant="destructive" onClick={handleDeleteGroup}>
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Group
          </Button>
        )}
      </div>

      {/* Group Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Invite Link</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input value={group.inviteCode} readOnly className="font-mono text-lg" />
              <Button onClick={copyInviteLink} size="icon">
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Share this code with friends to invite them to the group
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center justify-between">
              <span>Your Courses</span>
              <Dialog open={editCoursesOpen} onOpenChange={setEditCoursesOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <Settings className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Edit Your Courses</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 max-h-[400px] overflow-y-auto">
                    {courseCodes.map((code, index) => (
                      <div key={index} className="flex gap-2">
                        <CourseCombobox
                          value={code}
                          onValueChange={(value) => {
                            const newCourses = [...courseCodes];
                            newCourses[index] = value;
                            setCourseCodes(newCourses);
                          }}
                          placeholder="Select a course..."
                        />
                        {courseCodes.length > 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setCourseCodes(courseCodes.filter((_, i) => i !== index))
                            }
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                    <Button
                      variant="outline"
                      onClick={() => setCourseCodes([...courseCodes, ''])}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Course
                    </Button>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setEditCoursesOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleUpdateCourses}>Save Changes</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {currentMember?.courseCodes?.length > 0 ? (
                currentMember.courseCodes.map((code: string) => (
                  <Badge key={code} variant="secondary">
                    {code}
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No courses added yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Members */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Members ({group.members.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {group.members.map((member: any) => (
              <div
                key={member.clerkId}
                className="flex items-center justify-between p-3 border rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <Avatar className={`h-10 w-10`}>
                    <AvatarFallback className={`${getAvatarColor(member.clerkId)} text-white`}>
                      {getInitials(member.username)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{member.username}</span>
                      {member.clerkId === group.creatorClerkId && (
                        <Crown className="h-4 w-4 text-yellow-500" />
                      )}
                      {member.clerkId === userId && (
                        <Badge variant="outline" className="text-xs">
                          You
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {member.courseCodes?.map((code: string) => (
                        <span key={code} className="text-xs text-muted-foreground">
                          {code}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {isCreator && member.clerkId !== group.creatorClerkId && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveMember(member.userId.toString())}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Generate Button */}
      <Card>
        <CardContent className="pt-6">
          {group.members.some((m: any) => !m.courseCodes || m.courseCodes.length === 0) && (
            <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <p className="text-sm text-yellow-800 dark:text-yellow-200 font-medium">
                ⚠️ Some members haven&apos;t added courses yet
              </p>
              <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                Members without courses:{' '}
                {group.members
                  .filter((m: any) => !m.courseCodes || m.courseCodes.length === 0)
                  .map((m: any) => m.username)
                  .join(', ')}
              </p>
            </div>
          )}

          <Button
            onClick={handleGenerateTimetables}
            disabled={generating}
            size="lg"
            className="w-full"
          >
            <RefreshCw className={`h-5 w-5 mr-2 ${generating ? 'animate-spin' : ''}`} />
            {generating ? 'Generating Timetables...' : 'Generate Group Timetables'}
          </Button>
          <p className="text-sm text-muted-foreground text-center mt-3">
            This will create optimized timetables for all members, with common courses scheduled together
          </p>
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              Conflict Detected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <pre className="text-sm whitespace-pre-wrap bg-muted p-4 rounded-lg">{error}</pre>
              <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">How to resolve:</h4>
                <ol className="list-decimal list-inside space-y-1 text-sm">
                  <li>Check which courses are conflicting in the error message above</li>
                  <li>Ask members to remove or change conflicting courses</li>
                  <li>Click &quot;Generate Group Timetables&quot; again after changes</li>
                </ol>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Timetable Display */}
      {timetableData && myTimetable && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              Your Timetable
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Common courses are highlighted in blue. Hover over avatars to see who shares each class.
            </p>
          </CardHeader>
          <CardContent>
            <GroupTimetableGrid
              courses={myTimetable.courses.map((c: any) => ({
                courseCode: c.courseCode,
                courseName: c.courseName,
                indexNumber: c.indexNumber,
                classes: c.classes,
              }))}
              currentUserId={userId!}
              groupMembers={group.members}
              memberTimetables={timetableData.memberTimetables}
              commonCourseIndexes={timetableData.commonCourseIndexes}
            />

            {timetableData.commonCourses.length > 0 && (
              <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                <h4 className="font-semibold mb-2">Common Courses</h4>
                <p className="text-sm text-muted-foreground mb-2">
                  These courses are scheduled at the same time for multiple members:
                </p>
                <div className="flex flex-wrap gap-2">
                  {timetableData.commonCourses.map((code: string) => (
                    <Badge key={code} className="bg-blue-500">
                      {code} - Index {timetableData.commonCourseIndexes[code]}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
