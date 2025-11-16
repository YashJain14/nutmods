import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Calendar, Star, Users } from 'lucide-react';
import { getUserTimetables } from '@/lib/actions/timetable.actions';

export default async function TimetablePage() {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const result = await getUserTimetables(userId);
  const timetables = (result.success && result.data) ? result.data : [];

  return (
    <div className="container max-w-6xl py-8 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">My Timetables</h1>
          <p className="text-muted-foreground mt-2">
            Manage your course timetables
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/timetable/group">
            <Button size="lg" variant="outline">
              <Users className="h-5 w-5 mr-2" />
              Group Timetables
            </Button>
          </Link>
          <Link href="/timetable/new">
            <Button size="lg">
              <Plus className="h-5 w-5 mr-2" />
              Create New Timetable
            </Button>
          </Link>
        </div>
      </div>

      {timetables.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Calendar className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No timetables yet</h3>
            <p className="text-muted-foreground text-center mb-6">
              Create your first timetable by selecting your courses
            </p>
            <Link href="/timetable/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Timetable
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {timetables.map((timetable: any) => (
            <Link key={timetable._id} href={`/timetable/${timetable._id}`}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">{timetable.name}</CardTitle>
                    {timetable.isActive && (
                      <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {timetable.semester}
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-sm font-medium">
                      {timetable.courses.length} Course{timetable.courses.length !== 1 ? 's' : ''}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {timetable.courses.map((course: any) => (
                        <span
                          key={course.courseCode}
                          className="text-xs bg-primary/10 text-primary px-2 py-1 rounded"
                        >
                          {course.courseCode}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {timetable.isActive ? 'Active timetable' : 'Inactive'}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
