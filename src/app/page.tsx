'use client'

import * as React from 'react'
import { useState, useEffect, useCallback } from 'react'
import { useDebounce } from 'use-debounce'
import { motion } from 'framer-motion'
import { Header } from '@/components/header'
import { SearchBar } from '@/components/search-bar'
import { SidebarFilters } from '@/components/sidebar-filter'
import { SearchResults } from '@/components/search-results'

interface SearchResult {
  id: string
  title: string
  author: string
  score: number
  comment_count: number
  subreddit: string
  created_utc: string
  url: string
}

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery] = useDebounce(searchQuery, 500)
  const [results, setResults] = useState<SearchResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)
  
  // Filters
  const [selectedSubreddits, setSelectedSubreddits] = useState<string[]>([])
  const [scoreRange, setScoreRange] = useState<[number, number]>([-100, 50000])
  const [sortBy, setSortBy] = useState('relevance')
  const [dateRange, setDateRange] = useState({
    from: undefined,
    to: undefined,
  })

  // Simulate all subreddits from sample data
  const allSubreddits = ['askreddit', 'technology', 'programming', 'worldnews', 'science']

  const fetchResults = useCallback(async (resetPage = false) => {
    if (debouncedQuery.length === 0 && selectedSubreddits.length === 0) {
      setResults([])
      setHasMore(false)
      return
    }

    setIsLoading(true)
    
    try {
      const params = new URLSearchParams({
        q: debouncedQuery,
        page: (resetPage ? 1 : page).toString(),
        limit: '20',
        sort: sortBy,
        score_min: scoreRange[0].toString(),
        score_max: scoreRange[1].toString(),
        ...(dateRange.from && { after: Math.floor(dateRange.from.getTime() / 1000).toString() }),
        ...(dateRange.to && { before: Math.floor(dateRange.to.getTime() / 1000).toString() }),
        ...(selectedSubreddits.length > 0 && { subreddit: selectedSubreddits.join(',') }),
      })

      // Simulate API response with realistic delay
      await new Promise(resolve => setTimeout(resolve, 800))

      const mockResults: SearchResult[] = Array.from({ length: 20 }, (_, i) => ({
        id: `post_${resetPage ? i + 1 : results.length + i + 1}`,
        title: debouncedQuery
          ? `Post containing "${debouncedQuery}" - result ${resetPage ? page : results.length + i + 1}`
          : `Popular post on ${selectedSubreddits[0] || 'all'} - ${i + 1}`,
        author: `user_${Math.floor(Math.random() * 1000)}`,
        score: Math.floor(Math.random() * 5000) - 50,
        comment_count: Math.floor(Math.random() * 2000) + 1,
        subreddit: selectedSubreddits[Math.floor(Math.random() * selectedSubreddits.length)] || 
           allSubreddits[Math.floor(Math.random() * allSubreddits.length)],
        created_utc: new Date(
          2023 - Math.floor(Math.random() * 3),
          Math.floor(Math.random() * 12),
          Math.floor(Math.random() * 28)
        ).toISOString(),
        url: `https://reddit.com/r/${allSubreddits[0]}/comments/${Math.floor(Math.random() * 1000000)}`,
      }))

      if (resetPage) {
        setResults(mockResults)
      } else {
        setResults(prev => [...prev, ...mockResults])
      }
      
      setHasMore(mockResults.length >= 20)
    } catch (error) {
      console.error('Failed to fetch results:', error)
    } finally {
      setIsLoading(false)
    }
  }, [debouncedQuery, page, selectedSubreddits, scoreRange, sortBy, dateRange])

  useEffect(() => {
    setPage(1)
    fetchResults(true)
  }, [debouncedQuery, selectedSubreddits, scoreRange, sortBy, dateRange])

  useEffect(() => {
    if (page > 1) {
      fetchResults()
    }
  }, [page])

  const handleLoadMore = useCallback(() => {
    setPage(prev => prev + 1)
  }, [])

  return (
    <div className="min-h-screen">
      <Header />
      
      <main className="container max-w-7xl p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 space-y-4"
        >
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground to-accent bg-clip-text text-transparent">
            Search 50GB of Reddit History
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl">
            Explore millions of posts and discussions from Reddit's entire history.
            Instant search across all subreddits with advanced filtering.
          </p>
        </motion.div>

        <div className="mb-6">
          <SearchBar value={searchQuery} onChange={setSearchQuery} />
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          <SidebarFilters
            subreddits={allSubreddits}
            selectedSubreddits={selectedSubreddits}
            onSubredditChange={setSelectedSubreddits}
            scoreRange={scoreRange}
            onScoreChange={setScoreRange}
            sortBy={sortBy}
            onSortChange={setSortBy}
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
          />
          
          <div className="flex-1">
            <SearchResults
              results={results}
              isLoading={isLoading}
              hasMore={hasMore}
              onLoadMore={handleLoadMore}
            />
          </div>
        </div>
      </main>
    </div>
  )
}

// Add useDebounce hook since it's not in package.json
import { useEffect } from 'react'

function useDebounce<T>(value: T, delay: number): [T] {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return [debouncedValue]
}