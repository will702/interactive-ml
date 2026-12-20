'use client'
import { ReactNode } from 'react'
import ProgressBar from '@/components/ml/primitives/ProgressBar'

interface CVChapterProps {
  title: string
  subtitle?: string
  children: ReactNode
}

export default function CVChapter({ title, subtitle, children }: CVChapterProps) {
  return (
    <div className="min-h-[100dvh]">
      {/* Slim sticky context bar — nav lives in the sidebar / bottom nav */}
      <div
        className="sticky top-0 z-[var(--z-nav)] flex h-[var(--nav-height)] items-center justify-between border-b border-rule bg-paper/90 px-5 backdrop-blur-md"
      >
        <span className="font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-ink-faint">
          Computer Vision
        </span>
        <ProgressBar />
      </div>

      {/* Header */}
      <header className="content-column pb-6 pt-12 md:pt-16">
        {subtitle && (
          <p className="mb-3 font-sans text-sm text-ink-faint">{subtitle}</p>
        )}
        <h1 className="font-serif text-[var(--step-4)] font-semibold leading-[1.1] tracking-[-0.02em] text-ink [text-wrap:balance]">
          {title}
        </h1>
      </header>

      {/* Content */}
      <main className="content-column pb-24">{children}</main>
    </div>
  )
}
