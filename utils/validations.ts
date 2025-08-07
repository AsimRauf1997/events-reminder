import { z } from 'zod'

export const signUpSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  })

  export const signInSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  })
  export const eventSchema = z.object({
    title: z.string().min(1, 'Title is required').max(100, 'Title must be less than 100 characters'),
    description: z.string().max(500, 'Description must be less than 500 characters').optional(),
    date_time: z.string().refine((date) => {
      const eventDate = new Date(date)
      return eventDate > new Date()
    }, 'Event date must be in the future'),
    location: z.string().min(1, 'Location is required').regex(/^[A-Z]{2}-[A-Z]{2}:/, 'Location must include country code prefix (e.g., US-NY:New York)'),
    status: z.enum(['DRAFT', 'PUBLISHED', 'CANCELED']),
    reminder_minutes: z.number().min(15).max(10080).optional(), // 15 minutes to 7 days
  })