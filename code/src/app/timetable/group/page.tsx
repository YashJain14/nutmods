import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Users, Crown, Calendar } from 'lucide-react';
import { getUserTimetableGroups } from '@/lib/actions/timetable.actions';

export default async function GroupTimetablePage() {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const result = await getUserTimetableGroups(userId);
  const groups = (result.success && result.data) ? result.data : [];

  return (
    <div className="container max-w-6xl py-8 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Group Timetables</h1>
          <p className="text-muted-foreground mt-2">
            Collaborate with friends to create shared schedules
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/timetable">
            <Button size="lg" variant="outline">
              <Calendar className="h-5 w-5 mr-2" />
              Individual Timetables
            </Button>
          </Link>
          <Link href="/timetable/group/new">
            <Button size="lg">
              <Plus className="h-5 w-5 mr-2" />
              Create New Group
            </Button>
          </Link>
        </div>
      </div>

      {groups.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No groups yet</h3>
            <p className="text-muted-foreground text-center mb-6 max-w-md">
              Create a group or join one using an invite link to plan timetables together
            </p>
            <div className="flex gap-3">
              <Link href="/timetable/group/new">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Group
                </Button>
              </Link>
              <Link href="/timetable/group/join">
                <Button variant="outline">
                  Join with Invite Code
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((group: any) => {
            const isCreator = group.creatorId.toString() === userId.toString();
            return (
              <Link key={group._id} href={`/timetable/group/${group._id}`}>
                <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{group.name}</CardTitle>
                      {isCreator && (
                        <Crown className="h-5 w-5 text-yellow-500" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {group.semester}
                    </p>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {group.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {group.description}
                        </p>
                      )}
                      <div className="flex items-center gap-2 text-sm">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span>{group.members.length} member{group.members.length !== 1 ? 's' : ''}</span>
                      </div>
                      {group.isPrivate && (
                        <span className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                          Private
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      <div className="flex justify-center">
        <Link href="/timetable/group/join">
          <Button variant="outline">
            Join Group with Invite Code
          </Button>
        </Link>
      </div>
    </div>
  );
}
