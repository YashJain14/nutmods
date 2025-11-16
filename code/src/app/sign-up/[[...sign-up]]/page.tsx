import { SignUp } from '@clerk/nextjs'

export default function SignInPage() {
  return (
    <div className="bg-muted flex w-full flex-1 items-center justify-center p-6 md:p-10">
      <SignUp />
    </div>
  )
}