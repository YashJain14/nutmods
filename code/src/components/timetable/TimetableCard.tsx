'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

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

interface TimetableCardProps {
  combination: {
    id: number;
    courses: TimetableCourse[];
  };
  onSelect: () => void;
  onPreview: () => void;
}

export default function TimetableCard({
  combination,
  onSelect,
  onPreview,
}: TimetableCardProps) {
  // Group classes by day for summary
  const classesByDay: Record<string, number> = {};
  combination.courses.forEach((course) => {
    course.classes.forEach((cls) => {
      classesByDay[cls.day] = (classesByDay[cls.day] || 0) + 1;
    });
  });

  const daysWithClasses = Object.keys(classesByDay).sort();

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <CardTitle className="text-lg">Option {combination.id + 1}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          {combination.courses.map((course) => (
            <div
              key={course.courseCode}
              className="flex justify-between items-center text-sm"
            >
              <span className="font-medium">{course.courseCode}</span>
              <span className="text-muted-foreground">
                Index: {course.indexNumber}
              </span>
            </div>
          ))}
        </div>

        <div className="text-sm text-muted-foreground">
          <div>Classes on: {daysWithClasses.join(', ')}</div>
          <div>
            Total classes per week: {Object.values(classesByDay).reduce((a, b) => a + b, 0)}
          </div>
        </div>

        <div className="flex gap-2">
          <Button onClick={onPreview} variant="outline" className="flex-1">
            Preview
          </Button>
          <Button onClick={onSelect} className="flex-1">
            Select
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
