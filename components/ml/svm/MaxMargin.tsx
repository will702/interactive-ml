'use client'
import { useMemo, useState, useCallback, useRef, useEffect } from 'react'
import * as d3 from 'd3'
import { gaussianBlobs } from '@/lib/data/synthetic'
import { trainLinearSVM, predictSVM, marginWidth } from '@/lib/algorithms/svm-smo'
import { classColor } from '@/lib/scales'
import { InteractiveScatter, Point } from '@/components/ml/primitives/InteractiveScatter'

const W = 320, H = 280
const MARGIN = { top: 16, right: 16, bottom: 28, left: 32 }
const INNER_W = W - MARGIN.left - MARGIN.right
const INNER_H = H - MARGIN.top - MARGIN.bottom
const GRID = 30

// For the scrolly/scene mode we keep the old SVG approach unchanged
interface Props {
  progress?: number
  C?: number
}

function getIter(progress: number): number {
  if (progress < 0.25) return 0
  if (progress < 0.5) return 50
  if (progress < 0.75) return 200
  return 500
}

// ── Scrolly scene variant (unchanged) ───────────────────────────────────────

function MaxMarginScene({ progress, C: cProp }: Props) {
  const [playC] = useState(1.0)
  const activeC = cProp ?? playC

  const sceneIter = getIter(progress!)
  const showMargin = progress! >= 0.25
  const showSVRings = progress! >= 0.5
  const showReadout = progress! >= 0.75

  const data = useMemo(() => gaussianBlobs(2, 40, 1.5, 7), [])
  const xs = useMemo(() => data.map(p => [p.x, p.y]), [data])
  const labels = useMemo(() => data.map(p => p.label === 0 ? -1 : 1), [data])

  const { xDom, yDom, xScale, yScale } = useMemo(() => {
    const xExt = d3.extent(data, p => p.x) as [number, number]
    const yExt = d3.extent(data, p => p.y) as [number, number]
    const pad = 0.5
    const xDom: [number, number] = [xExt[0] - pad, xExt[1] + pad]
    const yDom: [number, number] = [yExt[0] - pad, yExt[1] + pad]
    return {
      xDom,
      yDom,
      xScale: d3.scaleLinear().domain(xDom).range([0, INNER_W]),
      yScale: d3.scaleLinear().domain(yDom).range([INNER_H, 0]),
    }
  }, [data])

  const model = useMemo(() => {
    if (sceneIter === 0) return null
    return trainLinearSVM(xs, labels, activeC, sceneIter)
  }, [xs, labels, activeC, sceneIter])

  const activeW = model?.w ?? [1, 0]
  const activeB = model?.b ?? 0

  const backgroundCells = useMemo(() => {
    if (!model) return []
    const stepX = (xDom[1] - xDom[0]) / GRID
    const stepY = (yDom[1] - yDom[0]) / GRID
    return Array.from({ length: GRID * GRID }, (_, idx) => {
      const i = idx % GRID, j = Math.floor(idx / GRID)
      const cx = xDom[0] + (i + 0.5) * stepX
      const cy = yDom[0] + (j + 0.5) * stepY
      const pred = predictSVM(model, [cx, cy])
      return {
        x: xScale(cx - stepX / 2),
        y: yScale(cy + stepY / 2),
        w: xScale(cx + stepX / 2) - xScale(cx - stepX / 2),
        h: yScale(cy - stepY / 2) - yScale(cy + stepY / 2),
        label: pred,
      }
    })
  }, [model, xDom, yDom, xScale, yScale])

  const boundaryLine = useMemo(() => {
    const [w0, w1] = activeW
    const norm = Math.sqrt(w0 * w0 + w1 * w1)
    if (norm < 1e-9) return null
    const x1 = xDom[0], x2 = xDom[1]
    const y1 = -(w0 * x1 + activeB) / (w1 || 1e-9)
    const y2 = -(w0 * x2 + activeB) / (w1 || 1e-9)
    return { x1: xScale(x1), y1: yScale(y1), x2: xScale(x2), y2: yScale(y2) }
  }, [activeW, activeB, xDom, xScale, yScale])

  const marginLines = useMemo(() => {
    if (!showMargin) return null
    const [w0, w1] = activeW
    const norm = Math.sqrt(w0 * w0 + w1 * w1)
    if (norm < 1e-9) return null
    const x1 = xDom[0], x2 = xDom[1]
    return [1, -1].map(sign => {
      const y1 = -(w0 * x1 + activeB - sign) / (w1 || 1e-9)
      const y2 = -(w0 * x2 + activeB - sign) / (w1 || 1e-9)
      return { x1: xScale(x1), y1: yScale(y1), x2: xScale(x2), y2: yScale(y2) }
    })
  }, [showMargin, activeW, activeB, xDom, xScale, yScale])

  const mw = model ? marginWidth(model) : null

  const svSet = useMemo(() => {
    if (!model || !showSVRings) return new Set<string>()
    return new Set(model.supportVectors.map(sv => `${sv[0].toFixed(4)},${sv[1].toFixed(4)}`))
  }, [model, showSVRings])

  return (
    <div>
      <svg width={W} height={H} role="img" aria-label="Maximal margin classifier visualization">
        <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
          {backgroundCells.map((cell, i) => (
            <rect key={i} x={cell.x} y={cell.y} width={cell.w} height={cell.h}
              fill={classColor(cell.label)} opacity={0.12} />
          ))}
          <line x1={0} y1={INNER_H} x2={INNER_W} y2={INNER_H} stroke="var(--rule)" />
          <line x1={0} y1={0} x2={0} y2={INNER_H} stroke="var(--rule)" />
          {marginLines && marginLines.map((ml, i) => (
            <line key={i} x1={ml.x1} y1={ml.y1} x2={ml.x2} y2={ml.y2}
              stroke="var(--ink-soft)" strokeWidth={1} strokeDasharray="4 3" />
          ))}
          {boundaryLine && (
            <line x1={boundaryLine.x1} y1={boundaryLine.y1}
              x2={boundaryLine.x2} y2={boundaryLine.y2}
              stroke="var(--ink)" strokeWidth={2} />
          )}
          {data.map((pt, i) => {
            const key = `${pt.x.toFixed(4)},${pt.y.toFixed(4)}`
            const isSV = svSet.has(key)
            return (
              <g key={i}>
                {isSV && (
                  <circle cx={xScale(pt.x)} cy={yScale(pt.y)} r={7}
                    fill="none" stroke="var(--accent)" strokeWidth={2} />
                )}
                <circle cx={xScale(pt.x)} cy={yScale(pt.y)} r={4}
                  fill={classColor(pt.label)} fillOpacity={0.85}
                  stroke="white" strokeWidth={1} />
              </g>
            )
          })}
        </g>
      </svg>
      {showReadout && mw !== null && (
        <div style={{ marginTop: '0.5rem', fontFamily: 'var(--font-mono)', fontSize: 'var(--step--1)', color: 'var(--ink-soft)' }}>
          margin width: {isFinite(mw) ? mw.toFixed(3) : '∞'}
          {model && <span> &nbsp;|&nbsp; SVs: {model.supportVectors.length}</span>}
        </div>
      )}
    </div>
  )
}

// ── Normalize raw data to 0-1 space ─────────────────────────────────────────

function initPoints(): Point[] {
  const raw = gaussianBlobs(2, 20, 1.5, 7)
  // find extents
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity
  for (const p of raw) {
    xMin = Math.min(xMin, p.x); xMax = Math.max(xMax, p.x)
    yMin = Math.min(yMin, p.y); yMax = Math.max(yMax, p.y)
  }
  const pad = 0.5
  xMin -= pad; xMax += pad; yMin -= pad; yMax += pad
  return raw.map(p => ({
    x: (p.x - xMin) / (xMax - xMin),
    y: 1 - (p.y - yMin) / (yMax - yMin),
    label: p.label,
  }))
}

// ── Interactive playground variant ──────────────────────────────────────────

const PW = 320, PH = 280

function MaxMarginPlayground({ C: cProp }: { C?: number }) {
  const [playC, setPlayC] = useState(1.0)
  const activeC = cProp ?? playC
  const [activeLabel, setActiveLabel] = useState(0)
  const [points, setPoints] = useState<Point[]>(initPoints)

  // Debounce: store points in a ref and compute model after 200ms idle
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [model, setModel] = useState(() => {
    const init = initPoints()
    const xs = init.map(p => [p.x * 6 - 3, p.y * 6 - 3])
    const labels = init.map(p => p.label === 0 ? -1 : 1)
    return trainLinearSVM(xs, labels, 1.0, 500)
  })

  const refit = useCallback((pts: Point[], C: number) => {
    if (pts.length < 4) return
    const classes = new Set(pts.map(p => p.label))
    if (classes.size < 2) return
    const xs = pts.map(p => [p.x * 6 - 3, p.y * 6 - 3])
    const labels = pts.map(p => p.label === 0 ? -1 : 1)
    setModel(trainLinearSVM(xs, labels, C, 500))
  }, [])

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  // Refit when C changes
  useEffect(() => {
    refit(points, activeC) // eslint-disable-line react-hooks/set-state-in-effect
  }, [activeC]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = useCallback((pts: Point[]) => {
    setPoints(pts)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      refit(pts, activeC)
    }, 200)
  }, [refit, activeC])

  // Compute background overlay and lines in 0-1 space
  const overlay = useMemo(() => {
    if (!model) return null
    const [w0, w1] = model.w
    const norm = Math.sqrt(w0 * w0 + w1 * w1)

    // Background grid cells
    const cells = []
    const step = 1 / GRID
    for (let j = 0; j < GRID; j++) {
      for (let i = 0; i < GRID; i++) {
        const nx = (i + 0.5) * step
        const ny = (j + 0.5) * step
        // convert to model space
        const mx = nx * 6 - 3
        const my = ny * 6 - 3
        const pred = predictSVM(model, [mx, my])
        cells.push(
          <rect key={`${i}-${j}`}
            x={i * step * PW} y={j * step * PH}
            width={step * PW + 1} height={step * PH + 1}
            fill={classColor(pred)} opacity={0.12} />
        )
      }
    }

    let boundaryEl = null
    let marginEls = null
    if (norm > 1e-9) {
      // Decision boundary: w0*mx + w1*my + b = 0
      // mx = nx*6-3, my = ny*6-3 → normalize back to 0-1
      // We'll compute at x=0 and x=1 in norm space
      const nx1 = 0, nx2 = 1
      const mx1 = nx1 * 6 - 3, mx2 = nx2 * 6 - 3
      const my1 = -(w0 * mx1 + model.b) / (w1 || 1e-9)
      const my2 = -(w0 * mx2 + model.b) / (w1 || 1e-9)
      const ny1 = 1 - (my1 + 3) / 6
      const ny2 = 1 - (my2 + 3) / 6

      boundaryEl = (
        <line
          x1={nx1 * PW} y1={ny1 * PH}
          x2={nx2 * PW} y2={ny2 * PH}
          stroke="var(--ink)" strokeWidth={2} />
      )

      marginEls = [1, -1].map(sign => {
        const my1s = -(w0 * mx1 + model.b - sign) / (w1 || 1e-9)
        const my2s = -(w0 * mx2 + model.b - sign) / (w1 || 1e-9)
        const ny1s = 1 - (my1s + 3) / 6
        const ny2s = 1 - (my2s + 3) / 6
        return (
          <line key={sign}
            x1={nx1 * PW} y1={ny1s * PH}
            x2={nx2 * PW} y2={ny2s * PH}
            stroke="var(--ink-soft)" strokeWidth={1} strokeDasharray="4 3" />
        )
      })
    }

    // Support vector rings — find which current points are SVs
    const svSet = new Set(
      model.supportVectors.map(sv => {
        const nx = (sv[0] + 3) / 6
        const ny = 1 - (sv[1] + 3) / 6
        return `${nx.toFixed(3)},${ny.toFixed(3)}`
      })
    )

    const svRings = points
      .filter(p => {
        const key = `${p.x.toFixed(3)},${p.y.toFixed(3)}`
        return svSet.has(key)
      })
      .map((p, i) => (
        <circle key={`sv-${i}`}
          cx={p.x * PW} cy={p.y * PH} r={11}
          fill="none" stroke="var(--accent)" strokeWidth={2} opacity={0.8} />
      ))

    return <>{cells}{marginEls}{boundaryEl}{svRings}</>
  }, [model, points])

  const mw = model ? marginWidth(model) : null

  return (
    <div>
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.75rem', fontFamily: 'var(--font-display)', fontSize: 'var(--step--1)', flexWrap: 'wrap' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--ink-soft)' }}>
          C
          <input
            type="range" min={-2} max={1} step={0.1}
            value={Math.log10(playC)}
            onChange={e => setPlayC(10 ** +e.target.value)}
            style={{ width: '80px' }}
          />
          <span style={{ minWidth: '3.5ch' }}>{playC.toFixed(2)}</span>
        </label>
        <div style={{ display: 'flex', gap: '0.25rem' }}>
          <button
            onClick={() => setActiveLabel(0)}
            style={{
              padding: '0.2em 0.6em',
              minHeight: '2.75rem',
              border: activeLabel === 0 ? '2px solid var(--accent)' : '1px solid var(--rule)',
              borderRadius: '4px',
              background: activeLabel === 0 ? 'var(--accent)' : 'transparent',
              color: activeLabel === 0 ? 'white' : 'var(--ink-soft)',
              fontFamily: 'var(--font-mono)',
              fontSize: 'var(--step--2)',
              cursor: 'pointer',
            }}
          >
            class 0
          </button>
          <button
            onClick={() => setActiveLabel(1)}
            style={{
              padding: '0.2em 0.6em',
              minHeight: '2.75rem',
              border: activeLabel === 1 ? '2px solid var(--ink)' : '1px solid var(--rule)',
              borderRadius: '4px',
              background: activeLabel === 1 ? 'var(--ink)' : 'transparent',
              color: activeLabel === 1 ? 'var(--paper)' : 'var(--ink-soft)',
              fontFamily: 'var(--font-mono)',
              fontSize: 'var(--step--2)',
              cursor: 'pointer',
            }}
          >
            class 1
          </button>
        </div>
      </div>

      <InteractiveScatter
        points={points}
        onChange={handleChange}
        width={PW}
        height={PH}
        mode="click"
        activeLabel={activeLabel}
      >
        {overlay}
      </InteractiveScatter>

      <div style={{ marginTop: '0.5rem', fontFamily: 'var(--font-mono)', fontSize: 'var(--step--1)', color: 'var(--ink-soft)' }}>
        margin: {mw !== null && isFinite(mw) ? mw.toFixed(3) : '∞'}
        {model && <span> &nbsp;|&nbsp; SVs: {model.supportVectors.length}</span>}
        <span style={{ marginLeft: '0.75rem', fontSize: '0.85em' }}>click to add &middot; click point to remove &middot; drag to move</span>
      </div>
    </div>
  )
}

// ── Main export — route to scene or playground ───────────────────────────────

export default function MaxMargin({ progress, C }: Props) {
  if (progress !== undefined) {
    return <MaxMarginScene progress={progress} C={C} />
  }
  return <MaxMarginPlayground C={C} />
}
