'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { MessageCircle, TrendingUp, Clock } from 'lucide-react'
import { formatDate, formatScore } from '@/lib/utils'

interface PostCardProps {
  id: string
  title: string
  author: string
  score: number
  comment_count: number
  subreddit: string
  created_utc: string
  url: string
}

export function PostCard({
  id,
  title,
  author,
  score,
  comment_count,
  subreddit,
  created_utc,
  url,
}: PostCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="group cursor-pointer"
    >
      <Link href={`/post/${id}`}>
        <div className="rounded-xl border border-border bg-card p-4 transition-all hover:border-accent/50 hover:shadow-lg relative overflow-hidden">
          {/* Subreddit pill */}
          <div className="absolute top-2 right-2">
            <span className="inline-flex items-center rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
              r/{subreddit}
            </span>
          </div>

          {/* Content */}
          <div className="space-y-3 pr-16">
            <h3 className="text-lg font-semibold leading-tight group-hover:text-accent transition-colors pr-2">
              {title}
            </h3>
            
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>{formatScore(score)} upvotes</span>
              </div>
              
              <div className="flex items-center gap-1">
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{comment_count.toLocaleString()} comments</span>
              </div>
              
              <div className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                <span>{formatDate(created_utc)}</span>
              </div>
            </div>
            
            <div className="text-sm text-muted-foreground">
              by u/{author}
            </div>
          </div>

          {/* Subtle gradient overlay */}
          <div 
            className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-background/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            aria-hidden="true"
          />
        </div>
      </Link>
    </motion.div>
  )
}