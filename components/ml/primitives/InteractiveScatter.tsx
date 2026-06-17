/**
 * InteractiveScatter
 * A 2D SVG scatter plot where users can author data by clicking and dragging.
 *
 * API:
 *   points      — array of { x: 0-1, y: 0-1, label: 0 | 1 | -1 }
 *   onChange    — called with the updated points array
 *   width       — SVG width in px (default 400)
 *   height      — SVG height in px (default 400)
 *   mode        — 'click' (add/remove on click) | 'paint' (drag to paint trail)
 *   activeLabel — label assigned to newly added points (default 0)
 *   children    — overlay rendered inside the SVG (decision boundary, etc.)
 *   className   — extra class on the outer wrapper div
 *
 * Coordinate system: all points are normalized 0–1 internally.
 * Dragging an existing point moves it. In paint mode, holding the button
 * paints new points as you move (debounced to 15px min distance).
 */
'use client'

import { useCallback, useLayoutEffect, useRef, useState, ReactNode } from 'react'

export interface Point {
  x: number
  y: number
  label: number
}

export interface InteractiveScatterProps {
  points: Point[]
  onChange: (points: Point[]) => void
  width?: number
  height?: number
  mode?: 'click' | 'paint'
  activeLabel?: number
  children?: ReactNode
  className?: string
}

const LABEL_COLORS: Record<number, string> = {
  0: 'var(--accent)',
  1: 'var(--ink)',
  [-1]: 'var(--ink-soft)',
}

const HIT_RADIUS = 10 // px — hit area for click-to-remove and drag

function clientToNorm(
  clientX: number,
  clientY: number,
  rect: DOMRect,
): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
    y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
  }
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2)
}

export function InteractiveScatter({
  points,
  onChange,
  width = 400,
  height = 400,
  mode = 'click',
  activeLabel = 0,
  children,
  className,
}: InteractiveScatterProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  // Index of the point currently being dragged; -1 when idle
  const dragIndexRef = useRef<number>(-1)
  // Whether the drag gesture actually moved the point (used to distinguish click vs drag)
  const didDragMoveRef = useRef(false)
  // Whether we're in an active mouse-down gesture
  const isPaintingRef = useRef(false)
  // Last painted position (in px) for paint-mode debounce
  const lastPaintPxRef = useRef<{ x: number; y: number } | null>(null)
  // Stable ref to current points so event handlers don't close over stale state
  const pointsRef = useRef(points)
  // Update synchronously before paint so event handlers never see a stale snapshot
  useLayoutEffect(() => {
    pointsRef.current = points
  })
  // Track drag index in state (for rendering) and ref (for event handlers)
  const [dragIndex, setDragIndex] = useState(-1)
  // Stable refs to window listeners so they can be removed after a paint gesture ends
  const windowMouseMoveRef = useRef<((e: MouseEvent) => void) | null>(null)
  const windowMouseUpRef = useRef<((e: MouseEvent) => void) | null>(null)
  const getRect = () => svgRef.current?.getBoundingClientRect() ?? null

  /** Find the nearest point within HIT_RADIUS px, return its index or -1 */
  const findNear = useCallback(
    (clientX: number, clientY: number): number => {
      const rect = getRect()
      if (!rect) return -1
      const px = clientX - rect.left
      const py = clientY - rect.top
      let best = -1
      let bestD = HIT_RADIUS
      pointsRef.current.forEach((pt, i) => {
        const d = dist(px, py, pt.x * rect.width, pt.y * rect.height)
        if (d < bestD) {
          bestD = d
          best = i
        }
      })
      return best
    },
    [],
  )

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (e.button !== 0) return
      e.preventDefault()

      const rect = getRect()
      if (!rect) return

      if (mode === 'paint') {
        isPaintingRef.current = true
        lastPaintPxRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }
        const norm = clientToNorm(e.clientX, e.clientY, rect)
        onChange([...pointsRef.current, { ...norm, label: activeLabel }])

        // Attach window-level listeners so the paint gesture survives leaving the SVG
        const handleWindowMouseMove = (ev: MouseEvent) => {
          const r = getRect()
          if (!r || !isPaintingRef.current) return
          const curPx = { x: ev.clientX - r.left, y: ev.clientY - r.top }
          const last = lastPaintPxRef.current
          if (last && dist(curPx.x, curPx.y, last.x, last.y) < 15) return
          lastPaintPxRef.current = curPx
          const n = clientToNorm(ev.clientX, ev.clientY, r)
          onChange([...pointsRef.current, { ...n, label: activeLabel }])
        }

        const handleWindowMouseUp = () => {
          isPaintingRef.current = false
          lastPaintPxRef.current = null
          if (windowMouseMoveRef.current) {
            window.removeEventListener('mousemove', windowMouseMoveRef.current)
            windowMouseMoveRef.current = null
          }
          if (windowMouseUpRef.current) {
            window.removeEventListener('mouseup', windowMouseUpRef.current)
            windowMouseUpRef.current = null
          }
        }

        windowMouseMoveRef.current = handleWindowMouseMove
        windowMouseUpRef.current = handleWindowMouseUp
        window.addEventListener('mousemove', handleWindowMouseMove)
        window.addEventListener('mouseup', handleWindowMouseUp)
        return
      }

      // click mode: check for existing point hit
      const nearIdx = findNear(e.clientX, e.clientY)
      if (nearIdx !== -1) {
        dragIndexRef.current = nearIdx
        setDragIndex(nearIdx)
        didDragMoveRef.current = false
        return
      }

      // No hit — add new point
      const norm = clientToNorm(e.clientX, e.clientY, rect)
      onChange([...pointsRef.current, { ...norm, label: activeLabel }])
    },
    [mode, activeLabel, onChange, findNear],
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const rect = getRect()
      if (!rect) return

      if (mode === 'paint' && isPaintingRef.current) {
        const curPx = { x: e.clientX - rect.left, y: e.clientY - rect.top }
        const last = lastPaintPxRef.current
        if (last && dist(curPx.x, curPx.y, last.x, last.y) < 15) return
        lastPaintPxRef.current = curPx
        const norm = clientToNorm(e.clientX, e.clientY, rect)
        onChange([...pointsRef.current, { ...norm, label: activeLabel }])
        return
      }

      const dragIdx = dragIndexRef.current
      if (dragIdx !== -1) {
        didDragMoveRef.current = true
        const norm = clientToNorm(e.clientX, e.clientY, rect)
        const next = [...pointsRef.current]
        next[dragIdx] = { ...next[dragIdx], ...norm }
        onChange(next)
        return
      }

    },
    [mode, activeLabel, onChange],
  )

  const handleMouseUp = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (e.button !== 0) return
      const dragIdx = dragIndexRef.current
      const didMove = didDragMoveRef.current

      dragIndexRef.current = -1
      setDragIndex(-1)
      didDragMoveRef.current = false
      isPaintingRef.current = false
      lastPaintPxRef.current = null

      // If we mousedown on a point (entering drag mode) but never moved,
      // treat it as a click → remove the point
      if (mode === 'click' && dragIdx !== -1 && !didMove) {
        const next = [...pointsRef.current]
        next.splice(dragIdx, 1)
        onChange(next)
      }
    },
    [mode, onChange],
  )

  const handleMouseLeave = useCallback(() => {
    // Cancel a drag-to-move gesture when the cursor exits the SVG.
    // Paint mode is handled by window-level listeners set up on mousedown,
    // so we deliberately leave isPaintingRef alone here.
    dragIndexRef.current = -1
    setDragIndex(-1)
    didDragMoveRef.current = false
  }, [])

  const emptyCursor = mode === 'click' || mode === 'paint' ? 'crosshair' : 'default'

  return (
    <div
      className={className}
      style={{
        display: 'inline-block',
        border: '1px solid var(--rule)',
        borderRadius: 'var(--radius)',
        background: 'var(--paper)',
        overflow: 'hidden',
        lineHeight: 0,
      }}
    >
      <svg
        ref={svgRef}
        width={width}
        height={height}
        style={{
          overflow: 'visible',
          cursor: emptyCursor,
          display: 'block',
          userSelect: 'none',
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      >
        {/* Overlay slot (decision boundaries, grids, etc.) */}
        {children}

        {/* Points */}
        {points.map((pt, i) => {
          const cx = pt.x * width
          const cy = pt.y * height
          const isActive = dragIndex === i
          const r = isActive ? 8 : 6
          const color = LABEL_COLORS[pt.label] ?? 'var(--ink-soft)'
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill={color}
              fillOpacity={0.85}
              stroke="var(--paper)"
              strokeWidth={1.5}
              style={{
                cursor: mode === 'click' ? 'pointer' : 'move',
                transition: isActive ? 'none' : undefined,
              }}
            />
          )
        })}
      </svg>
    </div>
  )
}
