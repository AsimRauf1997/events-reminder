import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createEvent } from '../events'
import { db } from '@/lib/db/index'
import { events, reminders } from '@/lib/db/schema'
import { getServerSession } from 'next-auth'
import { revalidatePath } from 'next/cache'

// Mock dependencies
vi.mock('@/lib/db/index', () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    query: {
      events: {
        findMany: vi.fn(),
      },
    },
  },
}))

vi.mock('next-auth', () => ({
  getServerSession: vi.fn(),
}))

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}))

// Mock the auth configuration
vi.mock('@/lib/auth', () => ({
  authOptions: {},
}))

// Mock crypto.randomUUID
const mockUUID = 'test-uuid-123'
vi.stubGlobal('crypto', {
  randomUUID: () => mockUUID,
})

describe('createEvent', () => {
  const mockSession = {
    user: {
      id: 'user-123',
      email: 'test@example.com',
      name: 'Test User',
    },
  }

  const mockFormData = (data: Record<string, any>) => {
    const formData = new FormData()
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined) {
        formData.append(key, value.toString())
      }
    })
    return formData
  }

  // Helper function to get a future date for testing
  const getFutureDate = (hoursFromNow = 24) => {
    const futureDate = new Date()
    futureDate.setHours(futureDate.getHours() + hoursFromNow)
    return futureDate.toISOString()
  }

  beforeEach(() => {
    vi.clearAllMocks()
    ;(getServerSession as any).mockResolvedValue(mockSession)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Authorization', () => {
    it('should return error when user is not authenticated', async () => {
      ;(getServerSession as any).mockResolvedValue(null)

      const formData = mockFormData({
        title: 'Test Event',
        date_time: getFutureDate(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'Unauthorized' })
      expect(db.insert).not.toHaveBeenCalled()
    })

    it('should return error when session has no user id', async () => {
      ;(getServerSession as any).mockResolvedValue({ user: {} })

      const formData = mockFormData({
        title: 'Test Event',
        date_time: getFutureDate(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'Unauthorized' })
      expect(db.insert).not.toHaveBeenCalled()
    })
  })

  describe('Validation', () => {
    it('should return error for missing title', async () => {
      const formData = mockFormData({
        date_time: getFutureDate(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'Invalid input: expected string, received null' })
      expect(db.insert).not.toHaveBeenCalled()
    })

    it('should return error for empty title', async () => {
      const formData = mockFormData({
        title: '',
        date_time: getFutureDate(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'Title is required' })
      expect(db.insert).not.toHaveBeenCalled()
    })

    it('should return error for title too long', async () => {
      const formData = mockFormData({
        title: 'a'.repeat(101), // 101 characters
        date_time: getFutureDate(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'Title must be less than 100 characters' })
      expect(db.insert).not.toHaveBeenCalled()
    })

    it('should return error for missing date_time', async () => {
      const formData = mockFormData({
        title: 'Test Event',
        location: 'US-NY:New York',
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'Invalid input: expected string, received null' })
      expect(db.insert).not.toHaveBeenCalled()
    })

    it('should return error for past date', async () => {
      const pastDate = new Date()
      pastDate.setDate(pastDate.getDate() - 1)

      const formData = mockFormData({
        title: 'Test Event',
        date_time: pastDate.toISOString(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'Event date must be in the future' })
      expect(db.insert).not.toHaveBeenCalled()
    })

    it('should return error for missing location', async () => {
      const formData = mockFormData({
        title: 'Test Event',
        date_time: getFutureDate(),
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'Invalid input: expected string, received null' })
      expect(db.insert).not.toHaveBeenCalled()
    })

    it('should return error for invalid location format', async () => {
      const formData = mockFormData({
        title: 'Test Event',
        date_time: getFutureDate(),
        location: 'New York', // Missing country code prefix
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'Location must include country code prefix (e.g., US-NY:New York)' })
      expect(db.insert).not.toHaveBeenCalled()
    })

    it('should return error for invalid status', async () => {
      const formData = mockFormData({
        title: 'Test Event',
        date_time: getFutureDate(),
        location: 'US-NY:New York',
        status: 'INVALID_STATUS',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'Invalid option: expected one of "DRAFT"|"PUBLISHED"|"CANCELED"' })
      expect(db.insert).not.toHaveBeenCalled()
    })

    it('should return error for invalid reminder_minutes', async () => {
      const formData = mockFormData({
        title: 'Test Event',
        date_time: getFutureDate(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
        reminder_minutes: '5', // Less than 15 minutes
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'Too small: expected number to be >=15' })
      expect(db.insert).not.toHaveBeenCalled()
    })

    it('should return error for reminder_minutes too large', async () => {
      const formData = mockFormData({
        title: 'Test Event',
        date_time: getFutureDate(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
        reminder_minutes: '10081', // More than 7 days
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'Too big: expected number to be <=10080' })
      expect(db.insert).not.toHaveBeenCalled()
    })
  })

  describe('Duplicate Detection', () => {
    it('should return error for duplicate title and date for same user', async () => {
      const futureDate = getFutureDate()
      const mockExistingEvent = {
        id: 'existing-event-id',
        title: 'Test Event',
        dateTime: new Date(futureDate),
        userId: 'user-123',
      }

      ;(db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue(mockExistingEvent),
          }),
        }),
      })

      const formData = mockFormData({
        title: 'Test Event',
        date_time: futureDate,
        location: 'US-NY:New York',
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'An event with this title and date already exists' })
      expect(db.insert).not.toHaveBeenCalled()
    })

    it('should allow same title and date for different users', async () => {
      ;(db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue(null), // No existing event
          }),
        }),
      })

      ;(db.insert as any).mockReturnValue({
        values: vi.fn().mockResolvedValue(undefined),
      })

      const formData = mockFormData({
        title: 'Test Event',
        date_time: getFutureDate(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ success: true })
      expect(db.insert).toHaveBeenCalledWith(events)
    })
  })

  describe('Successful Event Creation', () => {
    beforeEach(() => {
      ;(db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue(null), // No existing event
          }),
        }),
      })

      ;(db.insert as any).mockReturnValue({
        values: vi.fn().mockResolvedValue(undefined),
      })
    })

    it('should create event with all required fields', async () => {
      const futureDate = getFutureDate()
      const formData = mockFormData({
        title: 'Test Event',
        date_time: futureDate,
        location: 'US-NY:New York',
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ success: true })
      expect(db.insert).toHaveBeenCalledWith(events)
      expect(db.insert(events).values).toHaveBeenCalledWith({
        id: mockUUID,
        title: 'Test Event',
        description: null,
        dateTime: new Date(futureDate),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
        userId: 'user-123',
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      })
      expect(revalidatePath).toHaveBeenCalledWith('/dashboard')
    })

    it('should create event with optional description', async () => {
      const futureDate = getFutureDate()
      const formData = mockFormData({
        title: 'Test Event',
        description: 'This is a test event description',
        date_time: futureDate,
        location: 'US-NY:New York',
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ success: true })
      expect(db.insert(events).values).toHaveBeenCalledWith({
        id: mockUUID,
        title: 'Test Event',
        description: 'This is a test event description',
        dateTime: new Date(futureDate),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
        userId: 'user-123',
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      })
    })

    it('should create event with reminder', async () => {
      const futureDate = getFutureDate()
      const formData = mockFormData({
        title: 'Test Event',
        date_time: futureDate,
        location: 'US-NY:New York',
        status: 'PUBLISHED',
        reminder_minutes: '30',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ success: true })
      expect(db.insert).toHaveBeenCalledTimes(2) // Event + Reminder
      expect(db.insert(reminders).values).toHaveBeenCalledWith({
        id: mockUUID,
        eventId: mockUUID,
        userId: 'user-123',
        minutesBefore: 30,
        isTriggered: false,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      })
    })

    it('should create event with reminder_minutes as "none"', async () => {
      const futureDate = getFutureDate()
      const formData = mockFormData({
        title: 'Test Event',
        date_time: futureDate,
        location: 'US-NY:New York',
        status: 'PUBLISHED',
        reminder_minutes: 'none',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ success: true })
      expect(db.insert).toHaveBeenCalledTimes(1) // Only event, no reminder
      // The reminder should not be created when reminder_minutes is "none"
      expect(db.insert).toHaveBeenCalledWith(events)
    })

    it('should create event with different statuses', async () => {
      const statuses = ['DRAFT', 'PUBLISHED', 'CANCELED'] as const

      for (const status of statuses) {
        vi.clearAllMocks()
        ;(db.select as any).mockReturnValue({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              get: vi.fn().mockResolvedValue(null),
            }),
          }),
        })
        ;(db.insert as any).mockReturnValue({
          values: vi.fn().mockResolvedValue(undefined),
        })

        const formData = mockFormData({
          title: `Test Event ${status}`,
          date_time: getFutureDate(),
          location: 'US-NY:New York',
          status,
        })

        const result = await createEvent(formData)

        expect(result).toEqual({ success: true })
        expect(db.insert(events).values).toHaveBeenCalledWith(
          expect.objectContaining({
            status,
          })
        )
      }
    })
  })

  describe('Reminder Creation Edge Cases', () => {
    beforeEach(() => {
      ;(db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue(null),
          }),
        }),
      })

      ;(db.insert as any).mockReturnValue({
        values: vi.fn().mockResolvedValue(undefined),
      })
    })

    it('should not create reminder if reminder time is in the past', async () => {
      // This test should be removed since the validation prevents past dates
      // The validation will catch past dates before we even get to reminder creation
      const pastDate = new Date()
      pastDate.setMinutes(pastDate.getMinutes() - 1) // 1 minute ago

      const formData = mockFormData({
        title: 'Test Event',
        date_time: pastDate.toISOString(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
        reminder_minutes: '30',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ error: 'Event date must be in the future' })
      expect(db.insert).not.toHaveBeenCalled()
    })

    it('should create reminder for future event with valid reminder time', async () => {
      const futureDate = new Date()
      futureDate.setHours(futureDate.getHours() + 2) // 2 hours from now

      const formData = mockFormData({
        title: 'Test Event',
        date_time: futureDate.toISOString(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
        reminder_minutes: '30',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ success: true })
      expect(db.insert).toHaveBeenCalledTimes(2) // Event + Reminder
      expect(db.insert(reminders).values).toHaveBeenCalledWith({
        id: mockUUID,
        eventId: mockUUID,
        userId: 'user-123',
        minutesBefore: 30,
        isTriggered: false,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      })
    })
  })

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      ;(db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            get: vi.fn().mockRejectedValue(new Error('Database connection failed')),
          }),
        }),
      })

      const formData = mockFormData({
        title: 'Test Event',
        date_time: getFutureDate(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({
        error: 'Something went wrong. Please try again.',
      })
    })

    it('should handle reminder creation errors gracefully', async () => {
      ;(db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue(null),
          }),
        }),
      })

      ;(db.insert as any)
        .mockReturnValueOnce({
          values: vi.fn().mockResolvedValue(undefined),
        })
        .mockReturnValueOnce({
          values: vi.fn().mockRejectedValue(new Error('Reminder creation failed')),
        })

      const formData = mockFormData({
        title: 'Test Event',
        date_time: getFutureDate(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
        reminder_minutes: '30',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({
        error: 'Something went wrong. Please try again.',
      })
    })
  })

  describe('FormData Handling', () => {
    it('should handle empty string values correctly', async () => {
      ;(db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue(null),
          }),
        }),
      })

      ;(db.insert as any).mockReturnValue({
        values: vi.fn().mockResolvedValue(undefined),
      })

      const formData = mockFormData({
        title: 'Test Event',
        description: '', // Empty string
        date_time: getFutureDate(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ success: true })
      expect(db.insert(events).values).toHaveBeenCalledWith(
        expect.objectContaining({
          description: null, // Should be null, not empty string
        })
      )
    })

    it('should handle undefined values correctly', async () => {
      ;(db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue(null),
          }),
        }),
      })

      ;(db.insert as any).mockReturnValue({
        values: vi.fn().mockResolvedValue(undefined),
      })

      const formData = mockFormData({
        title: 'Test Event',
        date_time: getFutureDate(),
        location: 'US-NY:New York',
        status: 'PUBLISHED',
        // description and reminder_minutes are undefined
      })

      const result = await createEvent(formData)

      expect(result).toEqual({ success: true })
      expect(db.insert(events).values).toHaveBeenCalledWith(
        expect.objectContaining({
          description: null,
        })
      )
      // No reminder should be created when reminder_minutes is undefined
      expect(db.insert).toHaveBeenCalledWith(events)
    })
  })
}) 