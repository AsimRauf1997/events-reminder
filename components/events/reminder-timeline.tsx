'use client'

import { useMemo } from 'react'
import { Badge } from '@/components/ui/badge'
import { Clock, Calendar, Bell, AlertCircle } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { EventWithReminder } from '@/lib/db/schema'

interface ReminderTimelineProps {
  events: EventWithReminder[]
}

export function ReminderTimeline({ events }: ReminderTimelineProps) {
  const reminderData = useMemo(() => {
    const now = new Date()
    const reminders = events
      .filter(event => event.reminders && event.reminders.length > 0 && event.dateTime > now)
      .map(event => {
        const reminder = event.reminders[0]
        const reminderTime = new Date(event.dateTime.getTime() - (reminder.minutesBefore * 60 * 1000))
        const timeUntilReminder = reminderTime.getTime() - now.getTime()
        const timeUntilEvent = event.dateTime.getTime() - now.getTime()
        
        return {
          event,
          reminder,
          reminderTime,
          timeUntilReminder,
          timeUntilEvent,
          isReminderPast: reminderTime <= now,
          isEventSoon: timeUntilEvent <= (24 * 60 * 60 * 1000), // Within 24 hours
        }
      })
      .sort((a, b) => a.reminderTime.getTime() - b.reminderTime.getTime())
      .slice(0, 8) // Show only next 8 reminders

    return reminders
  }, [events])

  if (reminderData.length === 0) {
    return (
      <div className="bg-white rounded-lg border p-6">
        <div className="flex items-center space-x-2 mb-4">
          <Clock className="h-5 w-5 text-gray-400" />
          <h3 className="font-semibold text-gray-500">No Upcoming Reminders</h3>
        </div>
        <p className="text-sm text-gray-400">Create events with reminders to see them here.</p>
      </div>
    )
  }

  const formatReminderTime = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`
    if (minutes < 1440) return `${Math.floor(minutes / 60)}h`
    return `${Math.floor(minutes / 1440)}d`
  }

  const formatTimeUntil = (milliseconds: number) => {
    const minutes = Math.floor(milliseconds / (1000 * 60))
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (days > 0) return `${days}d`
    if (hours > 0) return `${hours}h`
    if (minutes > 0) return `${minutes}m`
    return 'now'
  }

  return (
    <div className="bg-white rounded-lg border p-6">
      <div className="flex items-center space-x-2 mb-6">
        <Bell className="h-5 w-5 text-blue-500" />
        <h3 className="font-semibold text-gray-900">Reminder Timeline</h3>
        <Badge variant="secondary" className="ml-auto">
          {reminderData.length} upcoming
        </Badge>
      </div>
      
      {/* Timeline */}
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
        
        <div className="space-y-6">
          {reminderData.map(({ event, reminder, reminderTime, timeUntilReminder, isReminderPast, isEventSoon }, index) => (
            <div key={event.id} className="relative flex items-start space-x-4">
              {/* Timeline dot */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className={`relative z-10 flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                    isReminderPast 
                      ? 'bg-green-100 border-green-500' 
                      : isEventSoon 
                        ? 'bg-orange-100 border-orange-500' 
                        : 'bg-blue-100 border-blue-500'
                  }`}>
                    {isReminderPast ? (
                      <Bell className="h-4 w-4 text-green-600" />
                    ) : isEventSoon ? (
                      <AlertCircle className="h-4 w-4 text-orange-600" />
                    ) : (
                      <Clock className="h-4 w-4 text-blue-600" />
                    )}
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>
                    {isReminderPast 
                      ? 'Reminder already sent' 
                      : isEventSoon 
                        ? 'Event happening soon' 
                        : 'Reminder pending'
                    }
                  </p>
                </TooltipContent>
              </Tooltip>
              
              {/* Content */}
              <div className="flex-1 min-w-0 pb-6">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900 truncate">{event.title}</h4>
                  <div className="flex items-center space-x-2">
                    <Badge 
                      variant={isReminderPast ? "default" : isEventSoon ? "destructive" : "outline"}
                      className="text-xs"
                    >
                      {formatReminderTime(reminder.minutesBefore)} before
                    </Badge>
                    {isEventSoon && (
                      <Badge variant="outline" className="text-xs text-orange-600 border-orange-200">
                        Soon
                      </Badge>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-3 w-3" />
                    <span>{event.dateTime.toLocaleDateString()}</span>
                    <span>{event.dateTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Clock className="h-3 w-3" />
                    <span>
                      {isReminderPast 
                        ? 'Reminder sent' 
                        : `Reminder in ${formatTimeUntil(timeUntilReminder)}`
                      }
                    </span>
                  </div>
                </div>
                
                <div className="mt-2 text-xs text-gray-400">
                  📍 {event.location}
                </div>
                
                {/* Progress bar for time until event */}
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>Reminder</span>
                    <span>Event</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div 
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        isReminderPast ? 'bg-green-500' : isEventSoon ? 'bg-orange-500' : 'bg-blue-500'
                      }`}
                      style={{ 
                        width: isReminderPast 
                          ? '100%' 
                          : `${Math.max(5, Math.min(95, ((reminder.minutesBefore * 60 * 1000 - timeUntilReminder) / (reminder.minutesBefore * 60 * 1000)) * 100))}%`
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Summary stats */}
      <div className="mt-6 pt-4 border-t border-gray-100">
        <div className="grid grid-cols-3 gap-4 text-center">
          <Tooltip>
            <TooltipTrigger asChild>
              <div>
                <div className="text-lg font-semibold text-green-600">
                  {reminderData.filter(r => r.isReminderPast).length}
                </div>
                <div className="text-xs text-gray-500">Sent</div>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>Reminders that have been sent</p>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <div>
                <div className="text-lg font-semibold text-orange-600">
                  {reminderData.filter(r => r.isEventSoon && !r.isReminderPast).length}
                </div>
                <div className="text-xs text-gray-500">Soon</div>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>Events happening within 24 hours</p>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <div>
                <div className="text-lg font-semibold text-blue-600">
                  {reminderData.filter(r => !r.isEventSoon && !r.isReminderPast).length}
                </div>
                <div className="text-xs text-gray-500">Pending</div>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>Reminders waiting to be sent</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  )
}
