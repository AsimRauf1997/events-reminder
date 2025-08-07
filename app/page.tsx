import { getEvents } from '@/lib/actions/events'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EventsSearch } from '@/components/events/events-search'
import { Calendar, MapPin, Clock, Filter } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import Link from 'next/link'

interface HomePageProps {
  searchParams: Promise<{
    page?: string
    search?: string
    status?: string
  }>
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams
  const page = Number(params.page) || 1
  const search = params.search || ''
  const status = params.status || 'PUBLISHED'

  const { events, total, totalPages, currentPage } = await getEvents({
    page,
    search,
    status,
    showPublishedOnly: true,
    sortOrder: 'asc'
  })

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(date))
  }

  const formatRelativeTime = (date: Date) => {
    const now = new Date()
    const eventDate = new Date(date)
    const diffTime = eventDate.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return 'Past'
    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Tomorrow'
    if (diffDays < 7) return `${diffDays} days`
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks`
    return `${Math.ceil(diffDays / 30)} months`
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'DRAFT':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      case 'CANCELED':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-purple-600/10" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-6xl">
              Discover Amazing Events
            </h1>
            <p className="mt-6 text-lg leading-8 text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
             {` Find and join the most exciting events happening around you. From workshops to meetups, 
              there's something for everyone.`}
            </p>
            <div className="mt-10 flex items-center justify-center gap-x-6">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link href="/dashboard">
                    <Button size="lg" className="text-base px-8 py-3">
                      Create Your Event
                    </Button>
                  </Link>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Start creating and managing your events</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link href="/dashboard">
                    <Button variant="outline" size="lg" className="text-base px-8 py-3">
                      View Dashboard
                    </Button>
                  </Link>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Access your event management dashboard</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>
      </div>

      {/* Events Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Search and Filter Bar */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <EventsSearch initialSearch={search} />
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <span className="text-sm text-slate-600 dark:text-slate-300">
                {search ? `Searching for "${search}"` : 'Showing published events'}
              </span>
            </div>
          </div>
        </div>

        {/* Events Grid */}
        {events.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="group relative bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:shadow-lg transition-all duration-300 overflow-hidden"
                >
                  {/* Status Badge */}
                  <div className="absolute top-4 right-4 z-10">
                    <Badge className={getStatusColor(event.status)}>
                      {event.status}
                    </Badge>
                  </div>

              

                  <div className="p-6">
                    {/* Event Title */}
                    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {event.title}
                    </h3>

                    {/* Event Description */}
                    {event.description && (
                      <p className="text-slate-600 dark:text-slate-300 text-sm mb-4 line-clamp-2">
                        {event.description}
                      </p>
                    )}

                    {/* Event Details */}
                    <div className="space-y-3">
                      {/* Date and Time */}
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                        <Calendar className="h-4 w-4 flex-shrink-0" />
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-slate-900 dark:text-white">
                            {formatDate(event.dateTime)}
                          </span>
                          <span className="text-xs">
                            {formatRelativeTime(event.dateTime)}
                          </span>
                        </div>
                      </div>

                      {/* Location */}
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                        <MapPin className="h-4 w-4 flex-shrink-0" />
                        <span className="text-sm">
                          {event.location.replace(/^[A-Z]{2}-[A-Z]{2}:/, '')}
                        </span>
                      </div>

                      {/* Reminder Info */}
                      {event.reminders.length > 0 && (
                        <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                          <Clock className="h-4 w-4 flex-shrink-0" />
                          <span className="text-sm font-medium">
                            Reminder set for {event.reminders[0].minutesBefore} minutes before
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-6 flex gap-2">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="flex-1"
                            asChild
                          >
                            <Link href={`/dashboard?event=${event.id}`}>
                              View Details
                            </Link>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>View detailed information about this event</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === 1}
                  asChild
                >
                  <Link href={`/?page=${currentPage - 1}${search ? `&search=${search}` : ''}`}>
                    Previous
                  </Link>
                </Button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNum = i + 1
                    return (
                      <Button
                        key={pageNum}
                        variant={currentPage === pageNum ? "default" : "outline"}
                        size="sm"
                        className="w-10 h-10"
                        asChild
                      >
                        <Link href={`/?page=${pageNum}${search ? `&search=${search}` : ''}`}>
                          {pageNum}
                        </Link>
                      </Button>
                    )
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === totalPages}
                  asChild
                >
                  <Link href={`/?page=${currentPage + 1}${search ? `&search=${search}` : ''}`}>
                    Next
                  </Link>
                </Button>
              </div>
            )}

            {/* Results Info */}
            <div className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
              {search ? (
                <>
                  Found {total} event{total !== 1 ? 's' : ''} 
                  {total > 0 && (
                    <> • Showing {((currentPage - 1) * 10) + 1} to {Math.min(currentPage * 10, total)} of {total} events</>
                  )}
                </>
              ) : (
                <>Showing {((currentPage - 1) * 10) + 1} to {Math.min(currentPage * 10, total)} of {total} events</>
              )}
            </div>
          </>
        ) : (
          /* Empty State */
          <div className="text-center py-16">
            <div className="mx-auto max-w-md">
              <div className="mx-auto h-24 w-24 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-6">
                <Calendar className="h-12 w-12 text-slate-400" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                {search ? 'No events found' : 'No events available'}
              </h3>
              <p className="text-slate-600 dark:text-slate-300 mb-6">
                {search 
                  ? `No events match your search for "${search}". Try adjusting your search terms or browse all events.`
                  : "There are no published events at the moment. Be the first to create one!"
                }
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button asChild>
                      <Link href="/dashboard">
                        Create Your First Event
                      </Link>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Start creating your first event</p>
                  </TooltipContent>
                </Tooltip>
                {search && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="outline" asChild>
                        <Link href="/">
                          Clear Search
                        </Link>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Clear search and show all events</p>
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-slate-600 dark:text-slate-400">
            <p>&copy; 2024 Events App. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
