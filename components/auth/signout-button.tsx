'use client'

import { Button } from '@/components/ui/button'
import { LogOut } from 'lucide-react'
import { signOut } from 'next-auth/react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export function SignOutButton() {
  const handleSignOut = async () => {
    await signOut({
      callbackUrl: '/signin'
    })
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sign Out
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        <p>Sign out of your account</p>
      </TooltipContent>
    </Tooltip>
  )
}