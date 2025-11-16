import { ClerkProvider } from '@/components/clerk-provider'
import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import '../../globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Mods Connect',
  description: 'Mods Connect',
}
export default function SignInLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ClerkProvider>
        <html lang="en" className="h-full" suppressHydrationWarning>

      <body>{children}</body>
    </html>
    </ClerkProvider>
  )
}