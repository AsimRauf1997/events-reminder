import { User, Event, Reminder, EventWithReminder } from '../lib/db/schema'

// Re-export schema types for easier imports
export type { User, Event, Reminder, EventWithReminder }

// Extended types for API responses
export interface UserWithEvents extends User {
  events: Event[]
}

export interface EventWithUserAndReminders extends Event {
  user: User
  reminders: Reminder[]
}

export interface ReminderWithEventAndUser extends Reminder {
  event: Event
  user: User
}

// Form types
export interface CreateEventFormData {
  title: string
  description?: string
  dateTime: Date
  location: string
  status: 'DRAFT' | 'PUBLISHED' | 'CANCELED'
}

export interface UpdateEventFormData extends Partial<CreateEventFormData> {
  id: string
}

export interface CreateReminderFormData {
  eventId: string
  minutesBefore: number
}

export interface UpdateReminderFormData extends Partial<CreateReminderFormData> {
  id: string
  isTriggered?: boolean
}

// API response types
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// Filter and search types
export interface EventFilters {
  status?: 'DRAFT' | 'PUBLISHED' | 'CANCELED'
  dateFrom?: Date
  dateTo?: Date
  location?: string
  userId?: string
}

export interface EventSearchParams {
  query?: string
  status?: string
  dateFrom?: string
  dateTo?: string
  location?: string
  page?: string
  limit?: string
}

// Dashboard types
export interface DashboardStats {
  totalEvents: number
  publishedEvents: number
  draftEvents: number
  canceledEvents: number
  upcomingEvents: number
  totalReminders: number
  activeReminders: number
}

export interface UpcomingEvent extends Event {
  reminders: Reminder[]
  daysUntil: number
  hoursUntil: number
} 