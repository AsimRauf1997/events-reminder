'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useFormStatus } from 'react-dom'
import type { EventWithReminder } from '@/lib/db/schema'

interface EventFormProps {
  onSubmit: (formData: FormData) => Promise<{ success?: boolean; error?: string }>
  defaultValues?: EventWithReminder
}

function SubmitButton() {
  const { pending } = useFormStatus()
  
  return (
    <Button type="submit" disabled={pending}>
      {pending ? 'Saving...' : 'Save Event'}
    </Button>
  )
}

export function EventForm({ onSubmit, defaultValues }: EventFormProps) {
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState(defaultValues?.status || 'DRAFT')

  const formatDateTimeLocal = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day}T${hours}:${minutes}`
  }

  async function handleSubmit(formData: FormData) {
    setError(null)
    formData.set('status', status)
    const result = await onSubmit(formData)
    if (result?.error) {
      setError(result.error)
    }
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
          {error}
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Label htmlFor="title">Title *</Label>
            </TooltipTrigger>
            <TooltipContent>
              <p>Enter a descriptive title for your event (max 100 characters)</p>
            </TooltipContent>
          </Tooltip>
          <Input
            id="title"
            name="title"
            required
            maxLength={100}
            defaultValue={defaultValues?.title}
            className="mt-1"
          />
        </div>

        <div className="md:col-span-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Label htmlFor="description">Description</Label>
            </TooltipTrigger>
            <TooltipContent>
              <p>Provide additional details about your event (optional, max 500 characters)</p>
            </TooltipContent>
          </Tooltip>
          <Textarea
            id="description"
            name="description"
            maxLength={500}
            defaultValue={defaultValues?.description || ''}
            className="mt-1"
            rows={3}
          />
        </div>

        <div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Label htmlFor="date_time">Date & Time *</Label>
            </TooltipTrigger>
            <TooltipContent>
              <p>Select when your event will take place</p>
            </TooltipContent>
          </Tooltip>
          <Input
            id="date_time"
            name="date_time"
            type="datetime-local"
            required
            defaultValue={defaultValues ? formatDateTimeLocal(defaultValues.dateTime) : ''}
            className="mt-1"
          />
        </div>

        <div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Label htmlFor="location">Location *</Label>
            </TooltipTrigger>
            <TooltipContent>
              <p>Enter the event location using the format: Country-State:City</p>
            </TooltipContent>
          </Tooltip>
          <Input
            id="location"
            name="location"
            required
            placeholder="US-NY:New York"
            defaultValue={defaultValues?.location}
            className="mt-1"
          />
          <p className="text-xs text-gray-500 mt-1">
            Format: Country-State:City (e.g., US-NY:New York)
          </p>
        </div>

        <div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Label htmlFor="status">Status</Label>
            </TooltipTrigger>
            <TooltipContent>
              <p>Draft: Private event, Published: Public event, Canceled: Cancelled event</p>
            </TooltipContent>
          </Tooltip>
          <Select value={status} onValueChange={(value) => setStatus(value as 'DRAFT' | 'PUBLISHED' | 'CANCELED')}>
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="PUBLISHED">Published</SelectItem>
              <SelectItem value="CANCELED">Canceled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Label htmlFor="reminder_minutes">Reminder</Label>
            </TooltipTrigger>
            <TooltipContent>
              <p>Set a notification reminder for this event</p>
            </TooltipContent>
          </Tooltip>
          <Select name="reminder_minutes" defaultValue={defaultValues?.reminders?.[0]?.minutesBefore?.toString() || 'none'}>
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="No reminder" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No reminder</SelectItem>
              <SelectItem value="15">15 minutes before</SelectItem>
              <SelectItem value="30">30 minutes before</SelectItem>
              <SelectItem value="60">1 hour before</SelectItem>
              <SelectItem value="120">2 hours before</SelectItem>
              <SelectItem value="1440">1 day before</SelectItem>
              <SelectItem value="2880">2 days before</SelectItem>
              <SelectItem value="10080">1 week before</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex justify-end space-x-2">
        <SubmitButton />
      </div>
    </form>
  )
}
