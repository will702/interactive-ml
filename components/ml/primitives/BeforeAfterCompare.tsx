/**
 * BeforeAfterCompare
 * A horizontal split-view with a draggable vertical divider for comparing
 * two side-by-side visual states (SVG charts, plots, etc.).
 *
 * API:
 *   before       — left panel content (ReactNode)
 *   afterContent — right panel content (ReactNode); named to avoid CSS ::after conflict
 *   beforeLabel  — label above left panel (default "Before")
 *   afterLabel   — label above right panel (default "After")
 *   height       — panel height in px (default 300)
 *   className    — extra class on the outer wrapper
 *
 * The divider is draggable; left panel width is clamped 10%–90%.
 * Respects prefers-reduced-motion: skips width transition on drag.
 */
'use client'

import { useCallback, useEffect, useRef, useState, ReactNode } from 'react'

export interface BeforeAfterCompareProps {
  before: ReactNode
  afterContent: ReactNode
  beforeLabel?: string
  afterLabel?: string
  height?: number
  className?: string
}

const CLAMP_MIN = 10
const CLAMP_MAX = 90

export function BeforeAfterCompare({
  before,
  afterContent,
  beforeLabel = 'Before',
  afterLabel = 'After',
  height = 300,
  className,
}: BeforeAfterCompareProps) {
  const [splitPct, setSplitPct] = useState(50)
  const [isDragging, setIsDragging] = useState(false)
  const isDraggingRef = useRef(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Detect reduced-motion preference
  const prefersReducedMotion =
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false

  const startDrag = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault()
    isDraggingRef.current = true
    setIsDragging(true)
  }, [])

  const updateSplit = useCallback((clientX: number) => {
    if (!isDraggingRef.current) return
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const pct = ((clientX - rect.left) / rect.width) * 100
    setSplitPct(Math.max(CLAMP_MIN, Math.min(CLAMP_MAX, pct)))
  }, [])

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDraggingRef.current) return
      updateSplit(e.clientX)
    },
    [updateSplit],
  )

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!isDraggingRef.current) return
      if (e.touches.length > 0) updateSplit(e.touches[0].clientX)
    },
    [updateSplit],
  )

  const stopDrag = useCallback(() => {
    isDraggingRef.current = false
    setIsDragging(false)
  }, [])

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', stopDrag)
    window.addEventListener('touchmove', handleTouchMove, { passive: false })
    window.addEventListener('touchend', stopDrag)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', stopDrag)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', stopDrag)
    }
  }, [handleMouseMove, handleTouchMove, stopDrag])

  const labelStyle: React.CSSProperties = {
    fontFamily: 'var(--font-code)',
    fontSize: 'var(--step--1)',
    color: 'var(--ink-soft)',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
    marginBottom: '0.4rem',
    userSelect: 'none',
  }

  const panelStyle: React.CSSProperties = {
    border: '1px solid var(--rule)',
    borderRadius: 'var(--radius)',
    background: 'var(--paper-warm)',
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: `${height}px`,
  }

  return (
    <div className={className} style={{ width: '100%' }}>
      {/* Labels row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          userSelect: 'none',
        }}
      >
        <div
          style={{
            ...labelStyle,
            width: `${splitPct}%`,
            paddingRight: '20px',
            transition: prefersReducedMotion ? 'none' : 'width 0.05s linear',
          }}
        >
          {beforeLabel}
        </div>
        <div
          style={{
            ...labelStyle,
            flex: 1,
            paddingLeft: '20px',
          }}
        >
          {afterLabel}
        </div>
      </div>

      {/* Panels + divider */}
      <div
        ref={containerRef}
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'stretch',
          gap: 0,
          cursor: isDragging ? 'col-resize' : 'default',
        }}
      >
        {/* Left panel */}
        <div
          style={{
            ...panelStyle,
            width: `${splitPct}%`,
            transition: prefersReducedMotion ? 'none' : 'width 0.05s linear',
            flexShrink: 0,
          }}
        >
          {before}
        </div>

        {/* Draggable divider */}
        <div
          style={{
            position: 'relative',
            width: '40px',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'col-resize',
            zIndex: 1,
          }}
          onMouseDown={startDrag}
          onTouchStart={startDrag}
        >
          {/* Thin line */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 0,
              bottom: 0,
              width: '1px',
              background: 'var(--rule)',
              transform: 'translateX(-50%)',
            }}
          />
          {/* Pill handle */}
          <div
            style={{
              position: 'relative',
              background: 'var(--paper)',
              border: '1px solid var(--rule)',
              borderRadius: '99px',
              padding: '4px 6px',
              fontSize: '11px',
              color: 'var(--ink-soft)',
              lineHeight: 1,
              cursor: 'col-resize',
              userSelect: 'none',
              boxShadow: '0 1px 4px oklch(0 0 0 / 0.08)',
            }}
          >
            ⟺
          </div>
        </div>

        {/* Right panel */}
        <div
          style={{
            ...panelStyle,
            flex: 1,
          }}
        >
          {afterContent}
        </div>
      </div>
    </div>
  )
}
