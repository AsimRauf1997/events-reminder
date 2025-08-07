// import { auth } from '@/lib/auth'
// import { redirect } from 'next/navigation'
import { SignUpForm } from '@/components/auth/signup-form'
import Link from 'next/link'

export default async function SignUpPage() {
  // const session = await auth()
  
  // if (session) {
  //   redirect('/dashboard')
  // }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-bold text-gray-900">
            Create your account
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Or{' '}
            <Link href="/signin" className="font-medium text-blue-600 hover:text-blue-500">
              sign in to your existing account
            </Link>
          </p>
        </div>
        <SignUpForm />
      </div>
    </div>
  )
}
