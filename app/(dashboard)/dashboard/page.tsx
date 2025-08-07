
'use client'
import { EventsTable } from '@/components/events/events-table'
import { CreateEventDialog } from '@/components/events/create-event-dialog'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

import {  Plus } from 'lucide-react'
import {  signOut, useSession } from 'next-auth/react'
import { SignOutButton } from '@/components/auth/signout-button'
import { useEffect } from 'react'



export default  function DashboardPage() {

  const { data: session, status } = useSession();

  // useEffect(() => {
  //   if (status === "authenticated" && session?.expires) {
  //     const sessionExpiryDate = new Date(session.expires);
  //     const now = new Date();

  //     if (sessionExpiryDate < now) {
  //       alert('Session expired please login again')
  //        signOut({
  //         callbackUrl: '/signin'
  //       })
  //     }
  //   }
  // }, [session, status]);



  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Event Management</h1>
              <p className="text-sm text-gray-600">Welcome back, {session?.user?.name || session?.user?.email}</p>
            </div>
            <div className="flex items-center space-x-4">
              <Tooltip>
                <TooltipTrigger asChild>
                  <CreateEventDialog>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Event
                    </Button>
                  </CreateEventDialog>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Create a new event</p>
                </TooltipContent>
              </Tooltip>
              <SignOutButton />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <EventsTable />
      </div>
    </div>
  )
}
