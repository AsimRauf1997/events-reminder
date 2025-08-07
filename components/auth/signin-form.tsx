'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { signInSchema } from '@/utils/validations'
import { signIn } from 'next-auth/react'

export function SignInForm() {
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    // Clear field error when user starts typing
    if (fieldErrors[name]) {
      setFieldErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    setIsLoading(true)

    // Client-side validation
    const validationResult = signInSchema.safeParse(formData)
    
    if (!validationResult.success) {
      const errors: Record<string, string> = {}
      validationResult.error.issues.forEach((issue) => {
        if (issue.path[0]) {
          errors[issue.path[0] as string] = issue.message
        }
      })
      setFieldErrors(errors)
      setIsLoading(false)
      return
    }

    const { email, password } = validationResult.data
    
    try {
      // Server-side validation and action
      const result = await signIn('credentials', {
        email,
        password,
        callbackUrl:'/dashboard'
      })
      
      if (result?.error) {
      
        switch (result.error) {
          case 'CredentialsSignin':
            setError('Invalid email or password. Please check your credentials and try again.')
            break
          default:
            setError('Authentication failed. Please check your credentials and try again.')
        }
      } 
      // redirect('/dashboard')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err) {
      console.error(err)
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
          {error}
        </div>
      )}
      
      <div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Label htmlFor="email">Email address</Label>
          </TooltipTrigger>
          <TooltipContent>
            <p>Enter your registered email address</p>
          </TooltipContent>
        </Tooltip>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={formData.email}
          onChange={handleInputChange}
          disabled={isLoading}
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
            <p>Enter your account password</p>
          </TooltipContent>
        </Tooltip>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={formData.password}
          onChange={handleInputChange}
          disabled={isLoading}
          className={`mt-1 ${fieldErrors.password ? 'border-red-500' : ''}`}
        />
        {fieldErrors.password && (
          <p className="text-red-500 text-sm mt-1">{fieldErrors.password}</p>
        )}
      </div>

      <Button 
        type="submit" 
        className="w-full" 
        disabled={isLoading}
      >
        {isLoading ? (
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            Signing in...
          </div>
        ) : (
          'Sign in'
        )}
      </Button>
    </form>
  )
}
