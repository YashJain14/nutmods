import { Header } from "@/components/layout/Header"
import { ProfileTabs } from "@/components/profile/ProfileTabs"
import { ClerkProvider } from "@/components/clerk-provider"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from 'sonner'
import '../globals.css'
import { UserProvider } from "@/contexts/UserContext"

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode
}) {

  return (
    <ClerkProvider>
      <UserProvider>
      <html lang="en" className="h-full" suppressHydrationWarning>
        <body>
          <ThemeProvider attribute="class" defaultTheme="light" >
            <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-6">
        
        <div className="mt-6">
          {children}
          <Toaster position="top-center" richColors />
        </div>
      </main>
    </div>
          </ThemeProvider>
        </body>
      </html>
      </UserProvider>
    </ClerkProvider>
  )
}