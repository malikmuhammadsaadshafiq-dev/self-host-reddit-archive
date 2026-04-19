'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { Search, Loader2 } from 'lucide-react'
import { PostCard } from './post-card'
import { format } from 'date-fns'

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

interface SearchResultsProps {
  results: SearchResult[]
  isLoading: boolean
  hasMore: boolean
  onLoadMore: () => void
}

export function SearchResults({ results, isLoading, hasMore, onLoadMore }: SearchResultsProps) {
  const [virtualIndex, setVirtualIndex] = React.useState(20)
  
  React.useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 1000 && !isLoading && hasMore) {
        onLoadMore()
      }
    }

    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [isLoading, hasMore, onLoadMore])

  if (results.length === 0 && !isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-12 text-center"
      >
        <Search className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">No results found</h3>
        <p className="text-sm text-muted-foreground max-w-sm">
          Try adjusting your search terms or filters to find what you're looking for.
        </p>
      </motion.div>
    )
  }

  return (
    <div className="space-y-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-sm text-muted-foreground"
      >
        {results.length.toLocaleString()} results found
      </motion.div>
      
      <div className="space-y-3">
        {results.map((result, index) => (
          <motion.div
            key={result.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
          >
            <PostCard {...result} />
          </motion.div>
        ))}
      </div>
      
      {isLoading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex justify-center py-8"
        >
          <Loader2 className="h-8 w-8 animate-spin text-accent" />
        </motion.div>
      )}
      
      {!isLoading && hasMore && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex justify-center pt-4"
        >
          <button
            onClick={onLoadMore}
            className="rounded-md bg-accent px-6 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent/90 focus:outline-none focus:ring-2 focus:ring-accent/50"
          >
            Load more results
          </button>
        </motion.div>
      )}
    </div>
  )
}