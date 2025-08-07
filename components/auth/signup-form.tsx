'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { signUpAction } from '@/lib/actions/auth'
import { useFormStatus } from 'react-dom'
import { signUpSchema } from '@/utils/validations'
import { redirect } from 'next/navigation'

function SubmitButton() {
  const { pending } = useFormStatus()
  
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? 'Creating account...' : 'Create account'}
    </Button>
  )
}

export function SignUpForm() {
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  async function handleSubmit(formData: FormData) {
    setError(null)
    setFieldErrors({})

    // Client-side validation
    const formDataObj = {
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      password: formData.get('password') as string,
    }

    const validationResult = signUpSchema.safeParse(formDataObj)
    
    if (!validationResult.success) {
      const errors: Record<string, string> = {}
      validationResult.error.issues.forEach((issue) => {
        if (issue.path[0]) {
          errors[issue.path[0] as string] = issue.message
        }
      })
      setFieldErrors(errors)
      return
    }

    // Server-side validation and action
    const result = await signUpAction(formData)
    if (result?.error) {
      setError(result.error)
    }
    if (result?.success){
      redirect('/auth/signin')
    }
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
          {error}
        </div>
      )}
      
      <div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Label htmlFor="name">Full name</Label>
          </TooltipTrigger>
          <TooltipContent>
            <p>Enter your full name as it should appear on your account</p>
          </TooltipContent>
        </Tooltip>
        <Input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          required
          className={`mt-1 ${fieldErrors.name ? 'border-red-500' : ''}`}
        />
        {fieldErrors.name && (
          <p className="text-red-500 text-sm mt-1">{fieldErrors.name}</p>
        )}
      </div>

      <div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Label htmlFor="email">Email address</Label>
          </TooltipTrigger>
          <TooltipContent>
            <p>Enter a valid email address for your account</p>
          </TooltipContent>
        </Tooltip>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={`mt-1 ${fieldErrors.email ? 'border-red-500' : ''}`}
        />
        {fieldErrors.email && (
          <p className="text-red-500 text-sm mt-1">{fieldErrors.email}</p>
        )}
      </div>

      <div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Label htmlFor="password">Password</Label>
          </TooltipTrigger>
          <TooltipContent>
            <p>Create a strong password (minimum 8 characters)</p>
          </TooltipContent>
        </Tooltip>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          className={`mt-1 ${fieldErrors.password ? 'border-red-500' : ''}`}
        />
        {fieldErrors.password && (
          <p className="text-red-500 text-sm mt-1">{fieldErrors.password}</p>
        )}
      </div>

      <SubmitButton />
    </form>
  )
}
