'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useDebounce } from '@/hooks/use-debounce'

interface EventsSearchProps {
  initialSearch?: string
  className?: string
}

export function EventsSearch({ initialSearch = '', className = '' }: EventsSearchProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [search, setSearch] = useState(initialSearch)
  const [isUpdatingFromUrl, setIsUpdatingFromUrl] = useState(false)
  const debouncedSearch = useDebounce(search, 500)
  const inputRef = useRef<HTMLInputElement>(null)

  // Update URL when debounced search changes (but not when updating from URL)
  useEffect(() => {
    if (isUpdatingFromUrl) return

    const params = new URLSearchParams(searchParams.toString())
    
    if (debouncedSearch) {
      params.set('search', debouncedSearch)
      params.set('page', '1') // Reset to first page when searching
    } else {
      params.delete('search')
    }
    
    const newUrl = `/?${params.toString()}`
    router.push(newUrl, { scroll: false })
  }, [debouncedSearch, router, searchParams, isUpdatingFromUrl])

  // Update local state when URL params change (only if different)
  useEffect(() => {
    const urlSearch = searchParams.get('search') || ''
    if (urlSearch !== search) {
      setIsUpdatingFromUrl(true)
      setSearch(urlSearch)
      // Reset the flag after a short delay to allow the state to update
      setTimeout(() => setIsUpdatingFromUrl(false), 0)
    }
  }, [searchParams])


  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value)
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className={`relative flex-1 max-w-md ${className}`}>
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search events by title or location..."
            value={search}
            onChange={handleInputChange}
            className="w-full pl-10 pr-10 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </TooltipTrigger>
      <TooltipContent>
        <p>Search for events by title or location</p>
      </TooltipContent>
    </Tooltip>
  )
} 