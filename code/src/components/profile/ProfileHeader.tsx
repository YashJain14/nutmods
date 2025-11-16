"use client"

import { useUser } from "@clerk/nextjs"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { ProfileTabs } from "./ProfileTabs"

export function ProfileHeader() {
  const { user } = useUser()

  if (!user) return null

  const username = user.username || "User"
  const email = user.emailAddresses?.[0]?.emailAddress || ""

  return (
    <div className="space-y-4 mb-6">

      <div className="flex items-center space-x-4">
        <Avatar className="h-16 w-16">
          <AvatarImage src={user.imageUrl} alt={username} />
          <AvatarFallback className="text-lg">
            {username.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            {username}
          </h2>
          <p className="text-sm text-muted-foreground">
            {email}
          </p>
        </div>
      </div>

      <ProfileTabs />
    </div>
  )
}