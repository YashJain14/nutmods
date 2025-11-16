'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import  CourseCombobox  from '@/components/timetable/CourseCombobox';
import { Plus, X, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

export default function NewGroupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [semester, setSemester] = useState('AY2024-25 Sem 2');
  const [isPrivate, setIsPrivate] = useState(false);
  const [courseCodes, setCourseCodes] = useState<string[]>(['']);
  const [loading, setLoading] = useState(false);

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

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error('Please enter a group name');
      return;
    }

    if (!semester.trim()) {
      toast.error('Please enter a semester');
      return;
    }

    // Filter out empty course codes
    const validCourses = courseCodes.filter(c => c.trim() !== '');

    setLoading(true);
    try {
      const response = await fetch('/api/timetable/group', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          semester,
          isPrivate,
          courseCodes: validCourses
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create group');
      }

      toast.success('Group created successfully!');
      router.push(`/timetable/group/${data._id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create group');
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
          <h1 className="text-3xl font-bold">Create New Group</h1>
          <p className="text-muted-foreground mt-1">
            Set up a group to plan timetables with friends
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Group Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Group Name *</Label>
            <Input
              id="name"
              placeholder="e.g., CS Study Group"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              placeholder="Describe your group..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="semester">Semester *</Label>
            <Input
              id="semester"
              placeholder="e.g., AY2024-25 Sem 2"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="private">Private Group</Label>
              <p className="text-sm text-muted-foreground">
                Only users with the invite link can join
              </p>
            </div>
            <Switch
              id="private"
              checked={isPrivate}
              onCheckedChange={setIsPrivate}
            />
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
        <Button onClick={handleSubmit} disabled={loading}>
          {loading ? 'Creating...' : 'Create Group'}
        </Button>
      </div>
    </div>
  );
}
