import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Inter as GeistSans } from 'next/font/google'

import { ThemeProvider } from '@/components/theme-provider'
import './globals.css'

const fontSans = GeistSans
const fontMono = GeistMono

export const metadata: Metadata = {
  title: 'Reddit Archive Explorer',
  description: 'A premium search and browse interface for Reddit historical data',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body 
        className={`${fontSans.variable} ${fontMono.variable} font-sans antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}