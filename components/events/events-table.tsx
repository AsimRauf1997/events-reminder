'use client'

import { useState, useEffect, useMemo } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  // getSortedRowModel,
  // getFilteredRowModel,
  // getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { getEvents, deleteEvent } from '@/lib/actions/events'
import { EditEventDialog } from './edit-event-dialog'
import { ReminderTimeline } from './reminder-timeline'
import { ChevronLeft, ChevronRight, ArrowUpDown, Trash2, Edit, Calendar, MapPin, Clock } from 'lucide-react'
import { useDebounce } from '@/hooks/use-debounce'
import type { EventWithReminder } from '@/lib/db/schema'

export function EventsTable() {
  const [data, setData] = useState<EventWithReminder[]>([])
  const [loading, setLoading] = useState(true)
  const [totalPages, setTotalPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dateFromFilter, setDateFromFilter] = useState('')
  const [dateToFilter, setDateToFilter] = useState('')
  const [reminderFilter, setReminderFilter] = useState<string>('all')
  const [sorting, setSorting] = useState<SortingState>([])

  const debouncedSearch = useDebounce(search, 500)

  const columns: ColumnDef<EventWithReminder>[] = useMemo(
    () => [
      {
        accessorKey: 'title',
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="h-auto p-0 font-semibold"
          >
            Title
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        ),
        cell: ({ row }) => (
          <div className="font-medium">{row.getValue('title')}</div>
        ),
      },
      {
        accessorKey: 'dateTime',
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="h-auto p-0 font-semibold"
          >
            Date & Time
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        ),
        cell: ({ row }) => {
          const date = new Date(row.getValue('dateTime'))
          return (
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <div>
                <div className="font-medium">{date.toLocaleDateString()}</div>
                <div className="text-sm text-gray-500">{date.toLocaleTimeString()}</div>
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'location',
        header: 'Location',
        cell: ({ row }) => (
          <div className="flex items-center space-x-2">
            <MapPin className="h-4 w-4 text-gray-500" />
            <span>{row.getValue('location')}</span>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="h-auto p-0 font-semibold"
          >
            Status
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        ),
        cell: ({ row }) => {
          const status = row.getValue('status') as string
          return (
            <Badge
              variant={
                status === 'PUBLISHED'
                  ? 'default'
                  : status === 'DRAFT'
                  ? 'secondary'
                  : 'destructive'
              }
            >
              {status}
            </Badge>
          )
        },
      },
      {
        accessorKey: 'reminder',
        header: 'Reminder',
        cell: ({ row }) => {
          const reminders = row.original.reminders
          if (!reminders || reminders.length === 0) {
            return <span className="text-gray-400">No reminder</span>
          }

          const formatReminderTime = (minutes: number) => {
            if (minutes < 60) return `${minutes}m before`
            if (minutes < 1440) return `${Math.floor(minutes / 60)}h before`
            return `${Math.floor(minutes / 1440)}d before`
          }

          return (
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-blue-500" />
              <Badge variant="outline" className="text-blue-600 border-blue-200">
                {formatReminderTime(reminders[0].minutesBefore)}
              </Badge>
            </div>
          )
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => {
          const event = row.original
          return (
            <div className="flex items-center space-x-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <EditEventDialog event={event}>
                    <Button variant="outline" size="sm">
                      <Edit className="h-4 w-4" />
                    </Button>
                  </EditEventDialog>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Edit event details</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(event.id)}
                    className="text-red-600 hover:text-red-700"
                    data-testid="delete-button"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Delete this event permanently</p>
                </TooltipContent>
              </Tooltip>
            </div>
          )
        },
      },
    ],
    []
  )

  const handleDelete = async (eventId: string) => {
    if (confirm('Are you sure you want to delete this event?')) {
      const result = await deleteEvent(eventId)
      if (result.success) {
        fetchEvents()
      }
    }
  }

  const fetchEvents = async () => {
    setLoading(true)
    const result = await getEvents({
      page: currentPage,
      search: debouncedSearch,
      status: statusFilter === 'all' ? undefined : statusFilter,
      dateFrom: dateFromFilter || undefined,
      dateTo: dateToFilter || undefined,
      hasReminder: reminderFilter === 'with' ? true : reminderFilter === 'without' ? false : undefined,
      sortBy: sorting[0]?.id || 'date_time',
      sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
    })
    setData(result.events)
    setTotalPages(result.totalPages)
    setLoading(false)
  }

  useEffect(() => {
    fetchEvents()
  }, [currentPage, debouncedSearch, statusFilter, dateFromFilter, dateToFilter, reminderFilter, sorting])

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    onSortingChange: setSorting,
    state: {
      sorting,
    },
  })

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search events by title or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="PUBLISHED">Published</SelectItem>
                  <SelectItem value="CANCELED">Canceled</SelectItem>
                </SelectContent>
              </Select>
            </TooltipTrigger>
            <TooltipContent>
              <p>Filter events by their current status</p>
            </TooltipContent>
          </Tooltip>
          
          <Tooltip>
            <TooltipTrigger asChild>
              <Select value={reminderFilter} onValueChange={setReminderFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="All reminders" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All reminders</SelectItem>
                  <SelectItem value="with">With reminder</SelectItem>
                  <SelectItem value="without">No reminder</SelectItem>
                </SelectContent>
              </Select>
            </TooltipTrigger>
            <TooltipContent>
              <p>Filter events by reminder status</p>
            </TooltipContent>
          </Tooltip>
          
          <Tooltip>
            <TooltipTrigger asChild>
              <Input
                type="date"
                placeholder="From date"
                value={dateFromFilter}
                onChange={(e) => setDateFromFilter(e.target.value)}
                className="w-[140px]"
              />
            </TooltipTrigger>
            <TooltipContent>
              <p>Show events from this date onwards</p>
            </TooltipContent>
          </Tooltip>
          
          <Tooltip>
            <TooltipTrigger asChild>
              <Input
                type="date"
                placeholder="To date"
                value={dateToFilter}
                onChange={(e) => setDateToFilter(e.target.value)}
                className="w-[140px]"
              />
            </TooltipTrigger>
            <TooltipContent>
              <p>Show events up to this date</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Reminder Timeline */}
      <ReminderTimeline events={data} />

      {/* Table */}
      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  No events found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-700">
          Page {currentPage} of {totalPages}
        </div>
        <div className="flex items-center space-x-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Go to previous page</p>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Go to next page</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  )
}
