'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { Download, Copy, Check, Docker, HardDrive, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Header } from '@/components/header'

interface DownloadOption {
  id: string
  title: string
  description: string
  link: string
  size: string
  checksum: string
  primaryAction: string
  icon: React.ReactNode
}

const downloadOptions: DownloadOption[] = [
  {
    id: 'docker',
    title: 'Docker Image',
    description: 'Pull the complete 50GB archive as a Docker container for easy deployment and access.',
    link: 'ghcr.io/reddit-archive/history:latest',
    size: '50GB (compressed image)',
    checksum: 'sha256:2f8cb7a8c9c4e4ffdfdc5c8a39c9b6c0a8f9b8c8e8d8c9b6c0a8f9b8c8e8d8',
    primaryAction: 'Pull Docker Image',
    icon: <Docker className="h-6 w-6" />
  },
  {
    id: 'torrent',
    title: 'Torrent Download',
    description: 'Download via BitTorrent for faster speeds and network redundancy.',
    link: 'magnet:?xt=urn:btih:6f8b8a0e8d4c9a6c0e8f9c8a6b0d8f7f8c9e5c6c0',
    size: '50GB (compressed)',
    checksum: 'sha256:1b7c8a9f8e8d9c6b0a8f9b8c8e8d8c9b6c0a8f1',
    primaryAction: 'Download Torrent',
    icon: <Download className="h-6 w-6" />
  },
  {
    id: 'direct',
    title: 'Direct HTTP',
    description: 'Download directly via HTTPS for simple, one-time access.',
    link: 'https://archive.reddit-data.com/reddit-history-v1.tar.gz',
    size: '50GB',
    checksum: 'sha256:3a7f8e8c9b6c0a8f9b8c8e8d8c9b6c0a8f9e8d',
    primaryAction: 'Download Archive',
    icon: <HardDrive className="h-6 w-6" />
  }
]

export default function DownloadPage() {
  const [copied, setCopied] = React.useState<string | null>(null)

  const copyToClipboard = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      setTimeout(() => setCopied(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      
      <main className="container max-w-4xl px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-foreground to-accent bg-clip-text text-transparent">
            Download Reddit Archive
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Access 50GB of complete Reddit historical data across all subreddits, dates, and posts.
          </p>
        </motion.div>

        <div className="grid gap-6 mb-12">
          {downloadOptions.map((option, index) => (
            <motion.div
              key={option.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="rounded-xl border border-border bg-card p-6 transition-all hover:border-accent/50"
            >
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-accent/10">
                      {option.icon}
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold">{option.title}</h3>
                      <p className="text-sm text-muted-foreground">{option.description}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Download className="h-4 w-4 text-muted-foreground" />
                      <span>{option.size}</span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-muted-foreground" />
                      <code className="text-xs font-mono bg-muted px-2 py-1 rounded">
                        {option.checksum.slice(0, 16)}...
                      </code>
                      <button
                        onClick={() => copyToClipboard(option.checksum, option.id)}
                        className="inline-flex items-center gap-1 text-xs text-accent hover:text-accent/90 transition-colors"
                      >
                        {copied === option.id ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copied === option.id ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Button 
                    onClick={() => copyToClipboard(option.link, `${option.id}-cmd`)}
                    className="text-sm bg-secondary text-secondary-foreground hover:bg-secondary/90"
                  >
                    {copied === `${option.id}-cmd` ? (
                      <>
                        <Check className="h-4 w-4 mr-2" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 mr-2" />
                        Copy Command
                      </>
                    )}
                  </Button>
                  <Button asChild>
                    <a href={option.link} download={option.id === 'direct'}>
                      {option.primaryAction}
                    </a>
                  </Button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="rounded-lg bg-muted p-6 space-y-4"
        >
          <h3 className="font-semibold text-lg">Quick Start CLI</h3>
          
          <div className="space-y-3">
            <div>
              <Label className="block text-sm font-medium mb-2">Docker</Label>
              <div className="flex gap-2">
                <code className="flex-1 bg-background p-2 rounded-md text-sm font-mono">
                  docker pull ghcr.io/reddit-archive/history:latest && docker run -p 3000:3000 reddit-archive
                </code>
                <Button
                  size="sm"
                  onClick={() => copyToClipboard('docker pull ghcr.io/reddit-archive/history:latest && docker run -p 3000:3000 reddit-archive', 'docker-cmd')}
                  variant="ghost"
                >
                  {copied === 'docker-cmd' ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            
            <div>
              <Label className="block text-sm font-medium mb-2">Manual</Label>
              <div className="flex gap-2">
                <code className="flex-1 bg-background p-2 rounded-md text-sm font-mono">
                  wget https://archive.reddit-data.com/reddit-history-v1.tar.gz && gunzip reddit-history-v1.tar.gz && ls -la
                </code>
                <Button
                  size="sm"
                  onClick={() => copyToClipboard('wget https://archive.reddit-data.com/reddit-history-v1.tar.gz && gunzip reddit-history-v1.tar.gz && ls -la', 'manual-cmd')}
                  variant="ghost"
                >
                  {copied === 'manual-cmd' ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  )
}