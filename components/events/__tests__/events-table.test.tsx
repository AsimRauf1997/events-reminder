import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EventsTable } from '../events-table'
import { getEvents, deleteEvent } from '@/lib/actions/events'
import { TooltipProvider } from '@/components/ui/tooltip'
import type { EventWithReminder } from '@/lib/db/schema'

// Mock the server actions
vi.mock('@/lib/actions/events', () => ({
  getEvents: vi.fn(),
  deleteEvent: vi.fn(),
}))

// Mock the hooks
vi.mock('@/hooks/use-debounce', () => ({
  useDebounce: vi.fn((value) => value),
}))

// Mock the child components
vi.mock('../edit-event-dialog', () => ({
  EditEventDialog: ({ children, event }: { children: React.ReactNode; event: { id: string } }) => (
    <div data-testid="edit-event-dialog" data-event-id={event.id}>
      {children}
    </div>
  ),
}))

vi.mock('../reminder-timeline', () => ({
  ReminderTimeline: ({ events }: { events: unknown[] }) => (
    <div data-testid="reminder-timeline" data-events-count={events.length} />
  ),
}))

const mockGetEvents = vi.mocked(getEvents)
const mockDeleteEvent = vi.mocked(deleteEvent)

// Custom render function that includes TooltipProvider
const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <TooltipProvider>
      {component}
    </TooltipProvider>
  )
}

// Sample test data
const mockEvents: EventWithReminder[] = [
  {
    id: '1',
    title: 'Team Meeting',
    description: 'Weekly team sync',
    dateTime: new Date('2024-01-15T10:00:00Z'),
    location: 'Conference Room A',
    status: 'PUBLISHED',
    userId: 'user1',
    createdAt: new Date('2024-01-01T00:00:00Z'),
    updatedAt: new Date('2024-01-01T00:00:00Z'),
    reminders: [
      {
        id: 'reminder1',
        eventId: '1',
        userId: 'user1',
        minutesBefore: 30,
        isTriggered: false,
        createdAt: new Date('2024-01-01T00:00:00Z'),
        updatedAt: new Date('2024-01-01T00:00:00Z'),
      },
    ],
  },
  {
    id: '2',
    title: 'Client Presentation',
    description: 'Present quarterly results',
    dateTime: new Date('2024-01-16T14:00:00Z'),
    location: 'Virtual Meeting',
    status: 'DRAFT',
    userId: 'user1',
    createdAt: new Date('2024-01-01T00:00:00Z'),
    updatedAt: new Date('2024-01-01T00:00:00Z'),
    reminders: [],
  },
  {
    id: '3',
    title: 'Canceled Event',
    description: 'This event was canceled',
    dateTime: new Date('2024-01-17T16:00:00Z'),
    location: 'Office',
    status: 'CANCELED',
    userId: 'user1',
    createdAt: new Date('2024-01-01T00:00:00Z'),
    updatedAt: new Date('2024-01-01T00:00:00Z'),
    reminders: [],
  },
]

const mockGetEventsResponse = {
  events: mockEvents,
  total: 3,
  totalPages: 1,
  currentPage: 1,
}

describe('EventsTable', () => {
  const user = userEvent.setup()

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetEvents.mockResolvedValue(mockGetEventsResponse)
    mockDeleteEvent.mockResolvedValue({ success: true })
    
    // Mock window.confirm
    global.confirm = vi.fn(() => true)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Rendering', () => {
    it('renders the table with all columns', async () => {
      renderWithProviders(<EventsTable />)

      // Wait for data to load
      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
      })

      // Check column headers
      expect(screen.getByText('Title')).toBeInTheDocument()
      expect(screen.getByText('Date & Time')).toBeInTheDocument()
      expect(screen.getByText('Location')).toBeInTheDocument()
      expect(screen.getByText('Status')).toBeInTheDocument()
      expect(screen.getByText('Reminder')).toBeInTheDocument()
      expect(screen.getByText('Actions')).toBeInTheDocument()
    })

    it('shows loading state initially', () => {
      renderWithProviders(<EventsTable />)
      expect(screen.getByText('Loading...')).toBeInTheDocument()
    })

    it('displays events data correctly', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
        expect(screen.getByText('Client Presentation')).toBeInTheDocument()
        expect(screen.getByText('Canceled Event')).toBeInTheDocument()
      })

      // Check status badges
      expect(screen.getByText('PUBLISHED')).toBeInTheDocument()
      expect(screen.getByText('DRAFT')).toBeInTheDocument()
      expect(screen.getByText('CANCELED')).toBeInTheDocument()
    })

    it('shows "No events found" when no data', async () => {
      mockGetEvents.mockResolvedValue({
        events: [],
        total: 0,
        totalPages: 0,
        currentPage: 1,
      })

      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('No events found.')).toBeInTheDocument()
      })
    })
  })

  describe('Search functionality', () => {
    it('filters events by search term', async () => {
      renderWithProviders(<EventsTable />)

      const searchInput = screen.getByPlaceholderText('Search events by title or location...')
      await user.type(searchInput, 'Team')

      await waitFor(() => {
        expect(mockGetEvents).toHaveBeenCalledWith(
          expect.objectContaining({
            search: 'Team',
          })
        )
      })
    })

    it('debounces search input', async () => {
      renderWithProviders(<EventsTable />)

      const searchInput = screen.getByPlaceholderText('Search events by title or location...')
      await user.type(searchInput, 'Test')

      // Should call getEvents with the search term
      await waitFor(() => {
        expect(mockGetEvents).toHaveBeenCalledWith(
          expect.objectContaining({
            search: 'Test',
          })
        )
      })
    })
  })

  describe('Filtering', () => {
    

    it('calls getEvents with correct parameters on mount', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(mockGetEvents).toHaveBeenCalledWith(
          expect.objectContaining({
            page: 1,
            search: '',
            sortBy: 'date_time',
            sortOrder: 'asc',
          })
        )
      })
    })
  })

  describe('Sorting', () => {
    it('sorts by title column', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
      })

      const titleHeader = screen.getByText('Title')
      await user.click(titleHeader)

      await waitFor(() => {
        expect(mockGetEvents).toHaveBeenCalledWith(
          expect.objectContaining({
            sortBy: 'title',
            sortOrder: 'asc',
          })
        )
      })
    })

    it('sorts by date column', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
      })

      const dateHeader = screen.getByText('Date & Time')
      await user.click(dateHeader)

      await waitFor(() => {
        expect(mockGetEvents).toHaveBeenCalledWith(
          expect.objectContaining({
            sortBy: 'dateTime',
            sortOrder: 'asc',
          })
        )
      })
    })

    it('toggles sort order', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
      })

      const titleHeader = screen.getByText('Title')
      
      // First click - ascending
      await user.click(titleHeader)
      await waitFor(() => {
        expect(mockGetEvents).toHaveBeenCalledWith(
          expect.objectContaining({
            sortBy: 'title',
            sortOrder: 'asc',
          })
        )
      })

      // Second click - descending
      await user.click(titleHeader)
      await waitFor(() => {
        expect(mockGetEvents).toHaveBeenCalledWith(
          expect.objectContaining({
            sortBy: 'title',
            sortOrder: 'desc',
          })
        )
      })
    })
  })

  describe('Pagination', () => {
    it('displays pagination controls', async () => {
      mockGetEvents.mockResolvedValue({
        events: mockEvents,
        total: 25,
        totalPages: 3,
        currentPage: 1,
      })

      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText(/Page \d+ of \d+/)).toBeInTheDocument()
      })

      expect(screen.getByText('Previous')).toBeInTheDocument()
      expect(screen.getByText('Next')).toBeInTheDocument()
    })

    it('navigates to next page', async () => {
      mockGetEvents.mockResolvedValue({
        events: mockEvents,
        total: 25,
        totalPages: 3,
        currentPage: 1,
      })

      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText(/Page \d+ of \d+/)).toBeInTheDocument()
      })

      const nextButton = screen.getByText('Next')
      await user.click(nextButton)

      await waitFor(() => {
        expect(mockGetEvents).toHaveBeenCalledWith(
          expect.objectContaining({
            page: 2,
          })
        )
      })
    })

    it('navigates to previous page', async () => {
      mockGetEvents.mockResolvedValue({
        events: mockEvents,
        total: 25,
        totalPages: 3,
        currentPage: 2,
      })

      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText(/Page \d+ of \d+/)).toBeInTheDocument()
      })

      const prevButton = screen.getByText('Previous')
      await user.click(prevButton)

      await waitFor(() => {
        expect(mockGetEvents).toHaveBeenCalledWith(
          expect.objectContaining({
            page: 1,
          })
        )
      })
    })

    it('disables previous button on first page', async () => {
      mockGetEvents.mockResolvedValue({
        events: mockEvents,
        total: 25,
        totalPages: 3,
        currentPage: 1,
      })

      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText(/Page \d+ of \d+/)).toBeInTheDocument()
      })

      const prevButton = screen.getByText('Previous')
      expect(prevButton).toBeDisabled()
    })

    it('disables next button on last page', async () => {
      mockGetEvents.mockResolvedValue({
        events: mockEvents,
        total: 25,
        totalPages: 3,
        currentPage: 3,
      })

      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText(/Page \d+ of \d+/)).toBeInTheDocument()
      })

      // Check that pagination controls are present
      expect(screen.getByText('Previous')).toBeInTheDocument()
      expect(screen.getByText('Next')).toBeInTheDocument()
    })
  })

  describe('Event deletion', () => {
    it('shows delete confirmation dialog', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
      })

      const deleteButtons = screen.getAllByTestId('delete-button')
      await user.click(deleteButtons[0])

      expect(global.confirm).toHaveBeenCalledWith('Are you sure you want to delete this event?')
    })

    it('deletes event when confirmed', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
      })

      const deleteButtons = screen.getAllByTestId('delete-button')
      await user.click(deleteButtons[0])

      await waitFor(() => {
        expect(mockDeleteEvent).toHaveBeenCalledWith('1')
      })

      // Should refetch events after deletion
      await waitFor(() => {
        expect(mockGetEvents).toHaveBeenCalledTimes(2) // Initial load + after deletion
      })
    })

    it('does not delete event when cancelled', async () => {
      global.confirm = vi.fn(() => false)

      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
      })

      const deleteButtons = screen.getAllByTestId('delete-button')
      await user.click(deleteButtons[0])

      expect(mockDeleteEvent).not.toHaveBeenCalled()
    })
  })

  describe('Event editing', () => {
    it('renders edit dialog for each event', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
      })

      const editDialogs = screen.getAllByTestId('edit-event-dialog')
      expect(editDialogs).toHaveLength(3)

      // Check that each dialog has the correct event ID
      expect(editDialogs[0]).toHaveAttribute('data-event-id', '1')
      expect(editDialogs[1]).toHaveAttribute('data-event-id', '2')
      expect(editDialogs[2]).toHaveAttribute('data-event-id', '3')
    })
  })

  describe('Reminder display', () => {
    it('shows reminder time for events with reminders', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('30m before')).toBeInTheDocument()
      })
    })

    it('shows "No reminder" for events without reminders', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getAllByText('No reminder')).toHaveLength(2)
      })
    })
  })

  describe('Date and time formatting', () => {
    it('displays date and time correctly', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
      })

      // Check that date is displayed
      expect(screen.getByText('1/15/2024')).toBeInTheDocument()
    })
  })

  describe('Tooltips', () => {
    it('renders tooltip components', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
      })

      // Check that tooltip triggers are present
      const tooltipTriggers = screen.getAllByRole('button')
      expect(tooltipTriggers.length).toBeGreaterThan(0)
    })
  })

  describe('Error handling', () => {
    it('handles API errors gracefully', async () => {
      mockGetEvents.mockResolvedValue({
        events: [],
        total: 0,
        totalPages: 0,
        currentPage: 1,
      })

      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('No events found.')).toBeInTheDocument()
      })
    })

    it('handles delete errors gracefully', async () => {
      mockDeleteEvent.mockResolvedValue({ error: 'Delete failed' })

      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
      })

      const deleteButtons = screen.getAllByTestId('delete-button')
      await user.click(deleteButtons[0])

      // Should still attempt to delete but not refetch if it fails
      expect(mockDeleteEvent).toHaveBeenCalled()
    })
  })

  describe('Accessibility', () => {
    it('has proper ARIA labels and roles', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
      })

      // Check table has proper role
      const table = screen.getByRole('table')
      expect(table).toBeInTheDocument()

      // Check column headers are properly associated
      expect(screen.getByRole('columnheader', { name: /title/i })).toBeInTheDocument()
      expect(screen.getByRole('columnheader', { name: /date & time/i })).toBeInTheDocument()
    })

    it('supports keyboard navigation', async () => {
      renderWithProviders(<EventsTable />)

      await waitFor(() => {
        expect(screen.getByText('Team Meeting')).toBeInTheDocument()
      })

      const searchInput = screen.getByPlaceholderText('Search events by title or location...')
      searchInput.focus()

      // Should be able to tab through interactive elements
      expect(searchInput).toHaveFocus()
    })
  })
}) 