'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { EventForm } from './event-form'
import { updateEvent } from '@/lib/actions/events'
import type { EventWithReminder } from '@/lib/db/schema'

interface EditEventDialogProps {
  children: React.ReactNode
  event: EventWithReminder
}

export function EditEventDialog({ children, event }: EditEventDialogProps) {
  const [open, setOpen] = useState(false)

  const handleSubmit = async (formData: FormData) => {
    const result = await updateEvent(event.id, formData)
    if (result.success) {
      setOpen(false)
    }
    return result
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Event</DialogTitle>
        </DialogHeader>
        <EventForm onSubmit={handleSubmit} defaultValues={event} />
      </DialogContent>
    </Dialog>
  )
}
