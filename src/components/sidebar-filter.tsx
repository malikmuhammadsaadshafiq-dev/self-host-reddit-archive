'use client'

import * as React from 'react'
import { Calendar, ChevronsUpDown, Filter } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Slider } from '@/components/ui/slider'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'

interface SidebarFiltersProps {
  subreddits: string[]
  selectedSubreddits: string[]
  onSubredditChange: (subreddits: string[]) => void
  scoreRange: [number, number]
  onScoreChange: (range: [number, number]) => void
  sortBy: string
  onSortChange: (sort: string) => void
  dateRange: { from: Date | undefined; to: Date | undefined }
  onDateRangeChange: (range: { from: Date | undefined; to: Date | undefined }) => void
}

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'new', label: 'Newest' },
  { value: 'top', label: 'Top' },
]

export function SidebarFilters({
  subreddits,
  selectedSubreddits,
  onSubredditChange,
  scoreRange,
  onScoreChange,
  sortBy,
  onSortChange,
  dateRange,
  onDateRangeChange,
}: SidebarFiltersProps) {
  return (
    <div className="w-full lg:w-64 border-b lg:border-b-0 lg:border-r border-border p-4 space-y-6">
      <div className="flex items-center justify-between lg:justify-start">
        <h3 className="font-semibold text-lg flex items-center gap-2">
          <Filter className="h-4 w-4" />
          Filters
        </h3>
      </div>

      {/* Sort Selector */}
      <div className="space-y-2">
        <Label>Sort by</Label>
        <select
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
        >
          {SORT_OPTIONS.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* Score Range */}
      <div className="space-y-3">
        <Label>Score Range</Label>
        <div className="space-y-2">
          <Slider
            value={scoreRange}
            onValueChange={(value) => onScoreChange(value as [number, number])}
            min={-100}
            max={50000}
            step={100}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{scoreRange[0].toLocaleString()}</span>
            <span>{scoreRange[1].toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Subreddit Multiselect */}
      <div className="space-y-2">
        <Label>Subreddits</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              className="w-full justify-between"
            >
              {selectedSubreddits.length > 0
                ? `${selectedSubreddits.length} selected`
                : "All subreddits"}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-full p-0">
            <div className="max-h-48 overflow-y-auto p-2">
              {subreddits.map(subreddit => (
                <div key={subreddit} className="flex items-center space-x-2 py-2 px-1 hover:bg-muted rounded">
                  <Checkbox
                    checked={selectedSubreddits.includes(subreddit)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        onSubredditChange([...selectedSubreddits, subreddit])
                      } else {
                        onSubredditChange(selectedSubreddits.filter(s => s !== subreddit))
                      }
                    }}
                  />
                  <Label className="text-sm font-normal cursor-pointer">
                    r/{subreddit}
                  </Label>
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Date Range */}
      <div className="space-y-2">
        <Label>Date Range</Label>
        <div className="space-y-2">
          <input
            type="date"
            value={dateRange.from ? dateRange.from.toISOString().split('T')[0] : ''}
            onChange={(e) => onDateRangeChange({ ...dateRange, from: e.target.value ? new Date(e.target.value) : undefined })}
            className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            placeholder="From"
          />
          <input
            type="date"
            value={dateRange.to ? dateRange.to.toISOString().split('T')[0] : ''}
            onChange={(e) => onDateRangeChange({ ...dateRange, to: e.target.value ? new Date(e.target.value) : undefined })}
            className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            placeholder="To"
          />
        </div>
      </div>
    </div>
  )
}