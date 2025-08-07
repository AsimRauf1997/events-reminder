'use client'

import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Calendar, MapPin, Clock } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { EventWithReminder } from '@/lib/db'

interface PublicEventsTableProps {
  events: EventWithReminder[]
}

export function PublicEventsTable({ events }: PublicEventsTableProps) {
  return (
    <div className="rounded-md border bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <Tooltip>
              <TooltipTrigger asChild>
                <TableHead>Event</TableHead>
              </TooltipTrigger>
              <TooltipContent>
                <p>Event title and name</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <TableHead>Date & Time</TableHead>
              </TooltipTrigger>
              <TooltipContent>
                <p>When the event will take place</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <TableHead>Location</TableHead>
              </TooltipTrigger>
              <TooltipContent>
                <p>Where the event will be held</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <TableHead>Description</TableHead>
              </TooltipTrigger>
              <TooltipContent>
                <p>Additional details about the event</p>
              </TooltipContent>
            </Tooltip>
          </TableRow>
        </TableHeader>
        <TableBody>
          {events.length > 0 ? (
            events.map((event) => (
              <TableRow key={event.id}>
                <TableCell>
                  <div className="font-medium">{event.title}</div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 text-gray-500" />
                    <div>
                      <div className="font-medium">{event.date_time.toLocaleDateString()}</div>
                      <div className="text-sm text-gray-500">{event.date_time.toLocaleTimeString()}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4 text-gray-500" />
                    <span>{event.location}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="max-w-xs truncate text-gray-600">
                    {event.description || 'No description'}
                  </div>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={4} className="h-24 text-center text-gray-500">
                No public events available.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
