'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import TimetableCard from '@/components/timetable/TimetableCard';
import TimetableGrid from '@/components/timetable/TimetableGrid';
import CourseCombobox from '@/components/timetable/CourseCombobox';
import { Loader2, X, Plus } from 'lucide-react';

interface ClassSession {
  type: string;
  group: string;
  day: string;
  time: string;
  venue: string;
  weeks: string;
}

interface TimetableCourse {
  courseCode: string;
  courseName: string;
  indexNumber: string;
  classes: ClassSession[];
}

interface TimetableCombination {
  id: number;
  courses: TimetableCourse[];
}

export default function NewTimetablePage() {
  const router = useRouter();
  const [courseCodes, setCourseCodes] = useState<string[]>(['']);
  const [timetableName, setTimetableName] = useState('');
  const [semester, setSemester] = useState('AY2024-25 Sem 2');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [combinations, setCombinations] = useState<TimetableCombination[]>([]);
  const [selectedCombination, setSelectedCombination] = useState<TimetableCombination | null>(null);
  const [previewCombination, setPreviewCombination] = useState<TimetableCombination | null>(null);
  const [error, setError] = useState('');

  const addCourseInput = () => {
    setCourseCodes([...courseCodes, '']);
  };

  const removeCourseInput = (index: number) => {
    const newCodes = courseCodes.filter((_, i) => i !== index);
    setCourseCodes(newCodes.length > 0 ? newCodes : ['']);
  };

  const updateCourseCode = (index: number, value: string) => {
    const newCodes = [...courseCodes];
    newCodes[index] = value.toUpperCase();
    setCourseCodes(newCodes);
  };

  const handleGenerate = async () => {
    setError('');
    const validCodes = courseCodes.filter(code => code.trim());

    if (validCodes.length === 0) {
      setError('Please enter at least one course code');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/timetable/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseCodes: validCodes }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to generate timetables');
        setCombinations([]);
        return;
      }

      setCombinations(data.combinations);

      if (data.totalCombinations === 0) {
        setError('No valid timetable combinations found. Please check for conflicts.');
      }
    } catch (err) {
      setError('An error occurred while generating timetables');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedCombination) {
      setError('Please select a timetable combination');
      return;
    }

    if (!timetableName.trim()) {
      setError('Please enter a name for your timetable');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const res = await fetch('/api/timetable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: timetableName,
          semester,
          courses: selectedCombination.courses.map(c => ({
            courseCode: c.courseCode,
            indexNumber: c.indexNumber,
          })),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to save timetable');
        return;
      }

      // Redirect to timetable view
      router.push(`/timetable/${data._id}`);
    } catch (err) {
      setError('An error occurred while saving the timetable');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container max-w-6xl py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Create New Timetable</h1>
        <p className="text-muted-foreground mt-2">
          Enter your course codes and we'll generate all possible non-conflicting timetables
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Course Selection</CardTitle>
          <CardDescription>
            Enter the course codes you want to take this semester
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            {courseCodes.map((code, index) => (
              <div key={index} className="flex gap-2">
                <div className="flex-1">
                  <CourseCombobox
                    value={code}
                    onValueChange={(value) => updateCourseCode(index, value)}
                    placeholder="Select a course..."
                  />
                </div>
                {courseCodes.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeCourseInput(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          <Button variant="outline" onClick={addCourseInput} className="w-full">
            <Plus className="h-4 w-4 mr-2" />
            Add Another Course
          </Button>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Timetable Name</Label>
              <Input
                id="name"
                placeholder="My Timetable"
                value={timetableName}
                onChange={(e) => setTimetableName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="semester">Semester</Label>
              <Input
                id="semester"
                placeholder="AY2024-25 Sem 2"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
              />
            </div>
          </div>

          <Button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full"
            size="lg"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Generate Timetables
          </Button>

          {error && (
            <div className="text-sm bg-destructive/10 p-4 rounded-md border border-destructive/20">
              <div className="space-y-1">
                {error.split('\n').map((line, idx) => {
                  // Skip empty lines in between
                  if (!line.trim()) return <div key={idx} className="h-2" />;

                  // Handle markdown-style bold
                  if (line.includes('**')) {
                    const parts = line.split('**');
                    return (
                      <div key={idx} className="text-destructive">
                        {parts.map((part, i) =>
                          i % 2 === 1 ? <strong key={i} className="font-bold">{part}</strong> : <span key={i}>{part}</span>
                        )}
                      </div>
                    );
                  }
                  return <div key={idx} className="text-destructive">{line}</div>;
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {combinations.length > 0 && (
        <>
          <div>
            <h2 className="text-2xl font-bold mb-4">
              Found {combinations.length} Possible Combination{combinations.length !== 1 ? 's' : ''}
            </h2>
            {selectedCombination && (
              <div className="mb-4 p-4 bg-primary/10 rounded-lg border border-primary">
                <p className="font-medium">
                  Selected: Option {selectedCombination.id + 1}
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {combinations.map((combination) => (
              <TimetableCard
                key={combination.id}
                combination={combination}
                onSelect={() => setSelectedCombination(combination)}
                onPreview={() => setPreviewCombination(combination)}
              />
            ))}
          </div>

          {selectedCombination && (
            <Card>
              <CardHeader>
                <CardTitle>Selected Timetable Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <TimetableGrid courses={selectedCombination.courses} />
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full mt-4"
                  size="lg"
                >
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Timetable
                </Button>
              </CardContent>
            </Card>
          )}
        </>
      )}

      <Dialog open={!!previewCombination} onOpenChange={() => setPreviewCombination(null)}>
        <DialogContent className="min-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Preview - Option {previewCombination ? previewCombination.id + 1 : ''}
            </DialogTitle>
          </DialogHeader>
          {previewCombination && (
            <TimetableGrid courses={previewCombination.courses} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
