'use client'
import { ReactNode, useRef, useEffect, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

interface ScrollyProps {
  frames: ReactNode[]    // narrative text frames (right side)
  scene: (progress: number) => ReactNode  // widget scene (left side)
  frameHeight?: string   // height of each frame (default: '80vh')
}

export default function Scrolly({ frames, scene, frameHeight = '80vh' }: ScrollyProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)
  const prefersReduced = useReducedMotion()

  useEffect(() => {
    if (prefersReduced) return

    const onScroll = () => {
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const total = el.offsetHeight - window.innerHeight
      const scrolled = -rect.top
      setProgress(Math.min(1, Math.max(0, scrolled / total)))
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [prefersReduced])

  if (prefersReduced) {
    // Reduced motion: show all frames statically
    return (
      <div className="flex flex-col gap-8">
        {frames.map((frame, i) => (
          <div key={i} className="rounded-md bg-accent-soft p-6">
            {frame}
          </div>
        ))}
        {scene(1)}
      </div>
    )
  }

  // frameHeight must be a vh value (e.g. '80vh')
  const totalHeight = `${frames.length * parseFloat(frameHeight)}vh`
  const frameIndex = Math.min(frames.length - 1, Math.floor(progress * frames.length))

  return (
    <div ref={containerRef} className="relative" style={{ height: totalHeight }}>
      {/* Sticky container */}
      <div className="sticky top-[var(--nav-height)] grid h-[calc(100vh-var(--nav-height))] grid-cols-2 items-start gap-8 py-8">
        {/* Left: widget scene */}
        <div className="sticky top-[var(--nav-height)] py-4">
          {scene(progress)}
        </div>
        {/* Right: narrative frame */}
        <div className="prose pt-8">
          {frames[frameIndex]}
        </div>
      </div>
    </div>
  )
}
