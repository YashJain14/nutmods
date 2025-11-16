import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import TimetableGrid from '@/components/timetable/TimetableGrid';
import { ArrowLeft, Star } from 'lucide-react';
import { getTimetableWithDetails } from '@/lib/actions/timetable.actions';
import TimetableActions from './TimetableActions';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function TimetableViewPage({ params }: PageProps) {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const { id } = await params;
  const result = await getTimetableWithDetails(userId, id);

  if (!result.success || !result.data) {
    redirect('/timetable');
  }

  const { timetable, courses: validCourses } = result.data;

  return (
    <div className="container max-w-7xl py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/timetable">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold">{timetable.name}</h1>
              {timetable.isActive && (
                <Star className="h-6 w-6 text-yellow-500 fill-yellow-500" />
              )}
            </div>
            <p className="text-muted-foreground">{timetable.semester}</p>
          </div>
        </div>

        <TimetableActions timetable={JSON.parse(JSON.stringify(timetable))} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Enrolled Courses</CardTitle>
          <CardDescription>
            {timetable.courses.length} course{timetable.courses.length !== 1 ? 's' : ''} in this timetable
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {timetable.courses.map((course: any) => {
              const details = validCourses.find((c: any) => c?.courseCode === course.courseCode);
              return (
                <div
                  key={course.courseCode}
                  className="flex justify-between items-center p-3 bg-muted/50 rounded-lg"
                >
                  <div>
                    <p className="font-semibold">{course.courseCode}</p>
                    {details && (
                      <p className="text-sm text-muted-foreground">{details.courseName}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">Index: {course.indexNumber}</p>
                    {details && (
                      <p className="text-xs text-muted-foreground">
                        {details.classes.length} class{details.classes.length !== 1 ? 'es' : ''}/week
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Weekly Schedule</CardTitle>
          <CardDescription>
            Your complete weekly timetable
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TimetableGrid courses={validCourses} />
        </CardContent>
      </Card>
    </div>
  );
}
