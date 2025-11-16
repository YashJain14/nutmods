'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import  CourseCombobox  from '@/components/timetable/CourseCombobox';
import { Plus, X, ArrowLeft, Users } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

function JoinGroupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [inviteCode, setInviteCode] = useState(searchParams.get('code') || '');
  const [groupInfo, setGroupInfo] = useState<any>(null);
  const [courseCodes, setCourseCodes] = useState<string[]>(['']);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (inviteCode) {
      fetchGroupInfo(inviteCode);
    }
  }, []);

  const fetchGroupInfo = async (code: string) => {
    setFetching(true);
    try {
      const response = await fetch(`/api/timetable/group/join?inviteCode=${code}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Invalid invite code');
      }

      setGroupInfo(data);
    } catch (error: any) {
      toast.error(error.message);
      setGroupInfo(null);
    } finally {
      setFetching(false);
    }
  };

  const handleFetchGroup = () => {
    if (!inviteCode.trim()) {
      toast.error('Please enter an invite code');
      return;
    }
    fetchGroupInfo(inviteCode);
  };

  const handleAddCourse = () => {
    setCourseCodes([...courseCodes, '']);
  };

  const handleRemoveCourse = (index: number) => {
    setCourseCodes(courseCodes.filter((_, i) => i !== index));
  };

  const handleCourseChange = (index: number, value: string) => {
    const newCourses = [...courseCodes];
    newCourses[index] = value;
    setCourseCodes(newCourses);
  };

  const handleJoin = async () => {
    // Filter out empty course codes
    const validCourses = courseCodes.filter(c => c.trim() !== '');

    setLoading(true);
    try {
      const response = await fetch('/api/timetable/group/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inviteCode,
          courseCodes: validCourses
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to join group');
      }

      toast.success('Joined group successfully!');
      router.push(`/timetable/group/${data._id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to join group');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container max-w-3xl py-8 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/timetable/group">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Join Group</h1>
          <p className="text-muted-foreground mt-1">
            Enter an invite code to join a timetable group
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invite Code</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Enter invite code (e.g., ABC12345)"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              maxLength={8}
              className="font-mono text-lg"
            />
            <Button onClick={handleFetchGroup} disabled={fetching}>
              {fetching ? 'Checking...' : 'Verify'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {groupInfo && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Group Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-muted-foreground">Group Name</Label>
                <p className="text-lg font-semibold">{groupInfo.name}</p>
              </div>

              {groupInfo.description && (
                <div>
                  <Label className="text-muted-foreground">Description</Label>
                  <p>{groupInfo.description}</p>
                </div>
              )}

              <div>
                <Label className="text-muted-foreground">Semester</Label>
                <p>{groupInfo.semester}</p>
              </div>

              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">
                  {groupInfo.members.length} member{groupInfo.members.length !== 1 ? 's' : ''}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Your Courses</CardTitle>
              <p className="text-sm text-muted-foreground">
                Add the courses you&apos;re planning to take
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {courseCodes.map((courseCode, index) => (
                <div key={index} className="flex gap-2">
                  <CourseCombobox
                    value={courseCode}
                    onValueChange={(value) => handleCourseChange(index, value)}
                    placeholder="Select a course..."
                  />
                  {courseCodes.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveCourse(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}

              <Button
                variant="outline"
                onClick={handleAddCourse}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Another Course
              </Button>
            </CardContent>
          </Card>

          <div className="flex gap-3 justify-end">
            <Link href="/timetable/group">
              <Button variant="outline">Cancel</Button>
            </Link>
            <Button onClick={handleJoin} disabled={loading}>
              {loading ? 'Joining...' : 'Join Group'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export default function JoinGroupPage() {
  return (
    <Suspense fallback={
      <div className="container max-w-3xl py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/3"></div>
          <div className="h-64 bg-muted rounded"></div>
        </div>
      </div>
    }>
      <JoinGroupContent />
    </Suspense>
  );
}
