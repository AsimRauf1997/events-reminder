'use server'

import { db } from '@/lib/db/index'
import { events, reminders } from '@/lib/db/schema'
import { revalidatePath } from 'next/cache'
import { eq, and, desc, asc, like, or, gte, lte } from 'drizzle-orm'
import { getServerSession } from 'next-auth'
import { authOptions } from '../auth'
import { eventSchema } from '@/utils/validations'


export async function createEvent(formData: FormData) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return { error: 'Unauthorized' }
    }

    const validatedFields = eventSchema.safeParse({
      title: formData.get('title'),
      description: formData.get('description') || undefined,
      date_time: formData.get('date_time'),
      location: formData.get('location'),
      status: formData.get('status'),
      reminder_minutes: (() => {
        const value = formData.get('reminder_minutes')
        return value && value !== 'none' ? Number(value) : undefined
      })(),
    })

    if (!validatedFields.success) {
      return {
        error: validatedFields.error.issues[0].message,
      }
    }

    const { title, description, date_time, location, status, reminder_minutes } = validatedFields.data

    // Check for duplicate title and date for the user
    const existingEvent = await db.select().from(events).where(
      and(
        eq(events.title, title),
        eq(events.dateTime, new Date(date_time)),
        eq(events.userId, session.user.id)
      )
    ).get()

    if (existingEvent) {
      return {
        error: 'An event with this title and date already exists',
      }
    }

    // Create event
    const eventId = crypto.randomUUID()
    await db.insert(events).values({
      id: eventId,
      title,
      description: description || null,
      dateTime: new Date(date_time),
      location,
      status,
      userId: session.user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    // Create reminder if specified
    if (reminder_minutes) {
      await createReminderForEvent(eventId, session.user.id, reminder_minutes, new Date(date_time), title)
    }

    revalidatePath('/dashboard')
    return { success: true }
  } catch (error) {
    console.error('Create event error:', error)
    return {
      error: 'Something went wrong. Please try again.',
    }
  }
}

export async function updateEvent(eventId: string, formData: FormData) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return { error: 'Unauthorized' }
    }

    const validatedFields = eventSchema.safeParse({
      title: formData.get('title'),
      description: formData.get('description') || undefined,
      date_time: formData.get('date_time'),
      location: formData.get('location'),
      status: formData.get('status'),
      reminder_minutes: (() => {
        const value = formData.get('reminder_minutes')
        return value && value !== 'none' ? Number(value) : undefined
      })(),
    })

    if (!validatedFields.success) {
      return {
        error: validatedFields.error.issues[0].message,
      }
    }

    const { title, description, date_time, location, status, reminder_minutes } = validatedFields.data
    const eventDate = new Date(date_time)

    // Check if event belongs to user
    const existingEvent = await db.select().from(events).where(
      and(eq(events.id, eventId), eq(events.userId, session.user.id))
    ).get()

    if (!existingEvent) {
      return { error: 'Event not found' }
    }

    // Check for duplicate title and date for the user (excluding current event)
    const duplicateEvent = await db.select().from(events).where(
      and(
        eq(events.title, title),
        eq(events.dateTime, eventDate),
        eq(events.userId, session.user.id),
        eq(events.id, eventId)
      )
    ).get()

    if (duplicateEvent && duplicateEvent.id !== eventId) {
      return {
        error: 'An event with this title and date already exists',
      }
    }

    // Update event
    await db.update(events).set({
      title,
      description: description || null,
      dateTime: eventDate,
      location,
      status,
      updatedAt: new Date(),
    }).where(eq(events.id, eventId))

    // Handle reminder update/deletion/creation based on event status
    if (status === 'CANCELED') {
      // If event is canceled, delete any existing reminders
      await handleReminderUpdate(eventId, session.user.id, undefined, eventDate, title)
    } else {
      // For PUBLISHED or DRAFT status, handle reminders normally
      await handleReminderUpdate(eventId, session.user.id, reminder_minutes, eventDate, title)
    }

    revalidatePath('/dashboard')
    return { success: true }
  } catch (error) {
    console.error('Update event error:', error)
    return {
      error: 'Something went wrong. Please try again.',
    }
  }
}

export async function deleteEvent(eventId: string) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return { error: 'Unauthorized' }
    }

    // Check if event belongs to user
    const existingEvent = await db.select().from(events).where(
      and(eq(events.id, eventId), eq(events.userId, session.user.id))
    ).get()

    if (!existingEvent) {
      return { error: 'Event not found' }
    }

    // Delete event (reminders will be deleted due to CASCADE)
    await db.delete(events).where(eq(events.id, eventId))

    revalidatePath('/dashboard')
    return { success: true }
  } catch (error) {
    console.error('Delete event error:', error)
    return {
      error: 'Something went wrong. Please try again.',
    }
  }
}

export async function getEvents(params: {
  page?: number
  search?: string
  status?: string
  dateFrom?: string
  dateTo?: string
  hasReminder?: boolean
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  showPublishedOnly?: boolean
}) {
  try {
    const session = await getServerSession(authOptions)
    
    const {
      page = 1,
      search = '',
      status,
      dateFrom,
      dateTo,
      hasReminder,
      sortOrder = 'asc',
      showPublishedOnly = false
    } = params

    const limit = 10
    const offset = (page - 1) * limit

    // Build WHERE conditions
    const whereConditions = []

    if (!showPublishedOnly && session?.user?.id) {
      whereConditions.push(eq(events.userId, session.user.id))
    } else if (showPublishedOnly) {
      whereConditions.push(eq(events.status, 'PUBLISHED'))
    }

    if (search) {
      whereConditions.push(
        or(
          like(events.title, `%${search}%`),
          like(events.location, `%${search}%`)
        )
      )
    }

    if (status) {
      whereConditions.push(eq(events.status, status as 'DRAFT' | 'PUBLISHED' | 'CANCELED'))
    }

    if (dateFrom) {
      whereConditions.push(gte(events.dateTime, new Date(dateFrom)))
    }

    if (dateTo) {
      whereConditions.push(lte(events.dateTime, new Date(dateTo)))
    }

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined

    // Get events with reminders
    const eventsWithReminders = await db.query.events.findMany({
      where: whereClause,
      with: {
        reminders: true,
      },
      orderBy: sortOrder === 'desc' ? desc(events.dateTime) : asc(events.dateTime),
      limit,
      offset,
    })

    // Filter by reminder presence if specified
    let filteredEvents = eventsWithReminders
    if (hasReminder !== undefined) {
      filteredEvents = eventsWithReminders.filter(event => 
        hasReminder ? event.reminders.length > 0 : event.reminders.length === 0
      )
    }

    // Get total count
    const totalEvents = await db.query.events.findMany({
      where: whereClause,
      with: {
        reminders: true,
      },
    })

    let totalFiltered = totalEvents
    if (hasReminder !== undefined) {
      totalFiltered = totalEvents.filter(event => 
        hasReminder ? event.reminders.length > 0 : event.reminders.length === 0
      )
    }

    const total = totalFiltered.length

    return {
      events: filteredEvents,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    }
  } catch (error) {
    console.error('Get events error:', error)
    return {
      events: [],
      total: 0,
      totalPages: 0,
      currentPage: 1,
    }
  }
}

async function createReminderForEvent(eventId: string, userId: string, minutesBefore: number, eventDate: Date, eventTitle: string) {
  const reminderId = crypto.randomUUID()
  const reminderTime = new Date(eventDate.getTime() - (minutesBefore * 60 * 1000))
  
  // Only create reminder if it's in the future
  if (reminderTime > new Date()) {
    await db.insert(reminders).values({
      id: reminderId,
      eventId,
      userId,
      minutesBefore,
      isTriggered: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    // Log reminder creation
    const relativeTime = formatRelativeTime(minutesBefore)
    console.log(`[REMINDER] Event: ${eventTitle}, User: ${userId}, Time: ${relativeTime}`)
  }
}

async function handleReminderUpdate(eventId: string, userId: string, reminderMinutes: number | undefined, newEventDate: Date, eventTitle: string) {
  // Get existing reminder
  const existingReminder = await db.select().from(reminders).where(eq(reminders.eventId, eventId)).get()

  if (reminderMinutes) {
    const newReminderTime = new Date(newEventDate.getTime() - (reminderMinutes * 60 * 1000))
    
    // Check if reminder time is still valid (in the future)
    if (newReminderTime <= new Date()) {
      // Delete invalid reminder
      if (existingReminder) {
        await db.delete(reminders).where(eq(reminders.eventId, eventId))
        console.log(`[REMINDER] Deleted invalid reminder for Event: ${eventTitle}, User: ${userId}`)
      }
      return
    }

    if (existingReminder) {
      // Update existing reminder
      await db.update(reminders).set({
        minutesBefore: reminderMinutes,
        isTriggered: false, // Reset trigger status if event date changed
        updatedAt: new Date(),
      }).where(eq(reminders.eventId, eventId))

      // Log reminder update
      const relativeTime = formatRelativeTime(reminderMinutes)
      console.log(`[REMINDER] Updated Event: ${eventTitle}, User: ${userId}, Time: ${relativeTime}`)
    } else {
      // Create new reminder
      await createReminderForEvent(eventId, userId, reminderMinutes, newEventDate, eventTitle)
    }
  } else if (existingReminder) {
    // Delete existing reminder if no reminder specified
    await db.delete(reminders).where(eq(reminders.eventId, eventId))
    console.log(`[REMINDER] Deleted reminder for Event: ${eventTitle}, User: ${userId}`)
  }
}

function formatRelativeTime(minutes: number): string {
  if (minutes < 60) return `${minutes}m before`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h before`
  return `${Math.floor(minutes / 1440)}d before`
}

// Background job to check and trigger reminders
export async function checkAndTriggerReminders() {
  try {
    const now = new Date()
    
    // Get all untriggered reminders
    const pendingReminders = await db.query.reminders.findMany({
      where: eq(reminders.isTriggered, false),
      with: {
        event: true,
        user: true,
      },
    })

    for (const reminder of pendingReminders) {
      const reminderTime = new Date(reminder.event.dateTime.getTime() - (reminder.minutesBefore * 60 * 1000))
      
      // Check if it's time to trigger the reminder
      if (now >= reminderTime) {
        // Mark as triggered
        await db.update(reminders).set({
          isTriggered: true,
          updatedAt: new Date(),
        }).where(eq(reminders.id, reminder.id))

        // Log the reminder notification
        const relativeTime = formatRelativeTime(reminder.minutesBefore)
        console.log(`[REMINDER] Event: ${reminder.event.title}, User: ${reminder.userId}, Time: ${relativeTime}`)
      }
    }
  } catch (error) {
    console.error('Error checking reminders:', error)
  }
}
