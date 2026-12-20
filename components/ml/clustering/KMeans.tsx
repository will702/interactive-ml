'use client'
import { useMemo, useState, useCallback } from 'react'
import * as d3 from 'd3'
import { gaussianBlobs, twoMoons } from '@/lib/data/synthetic'
import { runKMeans, elbowData } from '@/lib/algorithms/kmeans'
import { classColor } from '@/lib/scales'

const W = 320, H = 280
const MARGIN = { top: 16, right: 16, bottom: 28, left: 32 }
const INNER_W = W - MARGIN.left - MARGIN.right
const INNER_H = H - MARGIN.top - MARGIN.bottom

interface Props {
  progress?: number
  k?: number
  dataset?: 'blobs' | 'moons'
}

function StarPath(cx: number, cy: number, r: number): string {
  const pts: string[] = []
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2
    const ri = i % 2 === 0 ? r : r * 0.45
    pts.push(`${cx + ri * Math.cos(angle)},${cy + ri * Math.sin(angle)}`)
  }
  return `M${pts.join('L')}Z`
}

// Diamond shape for user-placed centroids
function DiamondPath(cx: number, cy: number, r: number): string {
  return `M${cx},${cy - r} L${cx + r * 0.7},${cy} L${cx},${cy + r} L${cx - r * 0.7},${cy} Z`
}

export default function KMeans({ progress, k: kProp, dataset: datasetProp }: Props) {
  const isScene = progress !== undefined

  const [playK, setPlayK] = useState(3)
  const [playDataset, setPlayDataset] = useState<'blobs' | 'moons'>('blobs')
  const [playStep, setPlayStep] = useState(0)
  const [stepKey, setStepKey] = useState(0)

  // Mode: 'run' | 'place-centroid' | 'paint'
  const [interactMode, setInteractMode] = useState<'run' | 'place-centroid' | 'paint'>('run')
  // User-placed centroids in data coords
  const [userCentroids, setUserCentroids] = useState<[number, number][]>([])
  // User-painted points in data coords [x, y]
  const [paintedPoints, setPaintedPoints] = useState<[number, number][]>([])
  const [isPainting, setIsPainting] = useState(false)
  const [lastPaintPx, setLastPaintPx] = useState<{ x: number; y: number } | null>(null)

  const activeK = isScene ? (kProp ?? 3) : playK
  const activeDataset = isScene ? (datasetProp ?? 'blobs') : playDataset

  const sceneStep = isScene ? Math.min(3, Math.floor((progress ?? 0) * 4)) : undefined

  const rawData = useMemo(
    () => activeDataset === 'blobs' ? gaussianBlobs(3, 60, 0.9, 42) : twoMoons(80, 0.15, 42),
    [activeDataset]
  )

  const basePoints = useMemo<[number, number][]>(
    () => rawData.map(p => [p.x, p.y]),
    [rawData]
  )

  // In paint mode, use painted points; otherwise use base dataset
  const points = useMemo<[number, number][]>(
    () => interactMode === 'paint' && paintedPoints.length >= activeK ? paintedPoints : basePoints,
    [interactMode, paintedPoints, basePoints, activeK]
  )

  const { xScale, yScale, xInverse, yInverse } = useMemo(() => {
    const xExtent = d3.extent(basePoints, p => p[0]) as [number, number]
    const yExtent = d3.extent(basePoints, p => p[1]) as [number, number]
    const pad = 0.4
    const xs = d3.scaleLinear().domain([xExtent[0] - pad, xExtent[1] + pad]).range([0, INNER_W])
    const ys = d3.scaleLinear().domain([yExtent[0] - pad, yExtent[1] + pad]).range([INNER_H, 0])
    return {
      xScale: xs,
      yScale: ys,
      xInverse: xs.invert.bind(xs),
      yInverse: ys.invert.bind(ys),
    }
  }, [basePoints])

  // Paint mode uses a fixed [-6, 6] domain
  const paintDomain = useMemo(() => ({
    xScale: d3.scaleLinear().domain([-6, 6]).range([0, INNER_W]),
    yScale: d3.scaleLinear().domain([-6, 6]).range([INNER_H, 0]),
    xInverse: d3.scaleLinear().domain([0, INNER_W]).range([-6, 6]),
    yInverse: d3.scaleLinear().domain([0, INNER_H]).range([6, -6]),
  }), [])

  const activeXScale = interactMode === 'paint' ? paintDomain.xScale : xScale
  const activeYScale = interactMode === 'paint' ? paintDomain.yScale : yScale
  const activeXInverse = interactMode === 'paint' ? paintDomain.xInverse : xInverse
  const activeYInverse = interactMode === 'paint' ? paintDomain.yInverse : yInverse

  const allStates = useMemo(
    () => {
      if (points.length < activeK) return null
      const initCentroids = (interactMode === 'place-centroid' && userCentroids.length === activeK)
        ? userCentroids
        : undefined
      return runKMeans(points, activeK, 20, 42, initCentroids)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [points, activeK, stepKey, userCentroids, interactMode]
  )

  const maxStep = allStates ? allStates.length - 1 : 0

  const activeStep = isScene
    ? Math.min(maxStep, sceneStep ?? 0)
    : Math.min(maxStep, playStep)

  const state = allStates ? allStates[activeStep] : null

  const elbow = useMemo(
    () => isScene ? null : elbowData(basePoints, 6),
    [isScene, basePoints]
  )

  const elbowMax = elbow ? Math.max(...elbow) : 1

  // SVG click handler for centroid placement and paint
  const handleSvgMouseDown = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (e.button !== 0) return
    const svg = e.currentTarget
    const rect = svg.getBoundingClientRect()
    const px = e.clientX - rect.left - MARGIN.left
    const py = e.clientY - rect.top - MARGIN.top

    if (interactMode === 'place-centroid') {
      if (userCentroids.length >= activeK) return
      const dx = activeXInverse(px)
      const dy = activeYInverse(py)
      const next = [...userCentroids, [dx, dy] as [number, number]]
      setUserCentroids(next)
      setPlayStep(0)
    } else if (interactMode === 'paint') {
      setIsPainting(true)
      setLastPaintPx({ x: px, y: py })
      const dx = activeXInverse(px)
      const dy = activeYInverse(py)
      setPaintedPoints(prev => [...prev, [dx, dy] as [number, number]])
      setPlayStep(0)
      setStepKey(k => k + 1)
    }
  }, [interactMode, userCentroids, activeK, activeXInverse, activeYInverse])

  const handleSvgMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (interactMode !== 'paint' || !isPainting) return
    const svg = e.currentTarget
    const rect = svg.getBoundingClientRect()
    const px = e.clientX - rect.left - MARGIN.left
    const py = e.clientY - rect.top - MARGIN.top

    if (lastPaintPx) {
      const distPx = Math.sqrt((px - lastPaintPx.x) ** 2 + (py - lastPaintPx.y) ** 2)
      if (distPx < 12) return
    }
    setLastPaintPx({ x: px, y: py })
    const dx = activeXInverse(px)
    const dy = activeYInverse(py)
    setPaintedPoints(prev => [...prev, [dx, dy] as [number, number]])
  }, [interactMode, isPainting, lastPaintPx, activeXInverse, activeYInverse])

  const handleSvgMouseUp = useCallback(() => {
    if (interactMode === 'paint') {
      setIsPainting(false)
      setLastPaintPx(null)
      setPlayStep(0)
      setStepKey(k => k + 1)
    }
  }, [interactMode])

  const resetAll = () => {
    setPlayStep(0)
    setStepKey(k => k + 1)
    setUserCentroids([])
    setPaintedPoints([])
    setIsPainting(false)
  }

  const notEnoughPoints = interactMode === 'paint' && paintedPoints.length < activeK

  return (
    <div>
      {!isScene && (
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.75rem', fontFamily: 'var(--font-display)', fontSize: 'var(--step--1)', flexWrap: 'wrap' }}>
          {interactMode === 'run' && (
            <>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--ink-soft)' }}>
                k
                <input
                  type="range" min={2} max={5} value={playK}
                  onChange={e => { setPlayK(+e.target.value); setPlayStep(0); setStepKey(k => k + 1); setUserCentroids([]) }}
                  style={{ width: '70px' }}
                />
                <span style={{ minWidth: '1.5ch' }}>{playK}</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--ink-soft)' }}>
                Dataset
                <select
                  value={playDataset}
                  onChange={e => { setPlayDataset(e.target.value as 'blobs' | 'moons'); setPlayStep(0); setStepKey(k => k + 1); setUserCentroids([]) }}
                  style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--1)', border: '1px solid var(--rule)', borderRadius: '4px', padding: '0.1rem 0.3rem' }}
                >
                  <option value="blobs">Gaussian blobs</option>
                  <option value="moons">Two moons</option>
                </select>
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => setPlayStep(s => Math.min(maxStep, s + 1))}
                  disabled={playStep >= maxStep}
                  style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--1)', padding: '0.2rem 0.6rem', minHeight: '2.75rem', border: '1px solid var(--rule)', borderRadius: '4px', cursor: playStep >= maxStep ? 'default' : 'pointer', opacity: playStep >= maxStep ? 0.4 : 1 }}
                >
                  Step →
                </button>
                <button
                  onClick={resetAll}
                  style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--1)', padding: '0.2rem 0.6rem', minHeight: '2.75rem', border: '1px solid var(--rule)', borderRadius: '4px', cursor: 'pointer' }}
                >
                  Reset
                </button>
              </div>
            </>
          )}

          {/* Mode toggle buttons */}
          <div style={{ display: 'flex', gap: '0.4rem', marginLeft: 'auto' }}>
            {(['run', 'place-centroid', 'paint'] as const).map(m => {
              const labels: Record<typeof m, string> = { 'run': 'Auto', 'place-centroid': 'Place Centroids', 'paint': 'Draw Data' }
              return (
                <button
                  key={m}
                  onClick={() => { setInteractMode(m); resetAll() }}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 'var(--step--2)',
                    padding: '0.2rem 0.5rem',
                    minHeight: '2.75rem',
                    border: '1px solid var(--rule)',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    background: interactMode === m ? 'var(--ink)' : 'transparent',
                    color: interactMode === m ? 'var(--paper)' : 'var(--ink-soft)',
                  }}
                >
                  {labels[m]}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Contextual instructions */}
      {!isScene && interactMode === 'place-centroid' && (
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--2)', color: 'var(--ink-soft)', marginBottom: '0.5rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <span>Click to place {activeK} centroids ({userCentroids.length}/{activeK} placed)</span>
          {userCentroids.length === activeK && (
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button
                onClick={() => setPlayStep(s => Math.min(maxStep, s + 1))}
                disabled={playStep >= maxStep}
                style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--2)', padding: '0.15rem 0.5rem', minHeight: '2.75rem', border: '1px solid var(--rule)', borderRadius: '4px', cursor: playStep >= maxStep ? 'default' : 'pointer', opacity: playStep >= maxStep ? 0.4 : 1 }}
              >
                Step →
              </button>
              <button
                onClick={resetAll}
                style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--2)', padding: '0.15rem 0.5rem', minHeight: '2.75rem', border: '1px solid var(--rule)', borderRadius: '4px', cursor: 'pointer' }}
              >
                Reset
              </button>
            </div>
          )}
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--ink-soft)' }}>
            k
            <input
              type="range" min={2} max={5} value={playK}
              onChange={e => { setPlayK(+e.target.value); resetAll() }}
              style={{ width: '60px' }}
            />
            <span style={{ minWidth: '1.5ch' }}>{playK}</span>
          </label>
        </div>
      )}

      {!isScene && interactMode === 'paint' && (
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--2)', color: 'var(--ink-soft)', marginBottom: '0.5rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <span>Paint points, then step K-Means on your data</span>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--ink-soft)' }}>
            k
            <input type="range" min={2} max={5} value={playK}
              onChange={e => { setPlayK(+e.target.value); setPlayStep(0); setStepKey(k => k + 1) }}
              style={{ width: '60px' }}
            />
            <span>{playK}</span>
          </label>
          {paintedPoints.length > 0 && (
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button
                onClick={() => setPlayStep(s => Math.min(maxStep, s + 1))}
                disabled={notEnoughPoints || playStep >= maxStep}
                style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--2)', padding: '0.15rem 0.5rem', minHeight: '2.75rem', border: '1px solid var(--rule)', borderRadius: '4px', cursor: (notEnoughPoints || playStep >= maxStep) ? 'default' : 'pointer', opacity: (notEnoughPoints || playStep >= maxStep) ? 0.4 : 1 }}
              >
                Step →
              </button>
              <button
                onClick={() => { setPaintedPoints([]); setPlayStep(0); setStepKey(k => k + 1) }}
                style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--2)', padding: '0.15rem 0.5rem', minHeight: '2.75rem', border: '1px solid var(--rule)', borderRadius: '4px', cursor: 'pointer' }}
              >
                Clear
              </button>
            </div>
          )}
          {notEnoughPoints && <span style={{ color: 'oklch(0.55 0.18 25)' }}>Paint at least {activeK} points</span>}
        </div>
      )}

      <svg
        width={W} height={H}
        role="img"
        aria-label="K-Means clustering visualization"
        style={{ cursor: (interactMode === 'place-centroid' && userCentroids.length < activeK) || interactMode === 'paint' ? 'crosshair' : 'default' }}
        onMouseDown={!isScene ? handleSvgMouseDown : undefined}
        onMouseMove={!isScene ? handleSvgMouseMove : undefined}
        onMouseUp={!isScene ? handleSvgMouseUp : undefined}
        onMouseLeave={!isScene ? handleSvgMouseUp : undefined}
      >
        <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
          <line x1={0} y1={INNER_H} x2={INNER_W} y2={INNER_H} stroke="var(--rule)" />
          <line x1={0} y1={0} x2={0} y2={INNER_H} stroke="var(--rule)" />

          {/* Render data points */}
          {points.map((pt, i) => {
            const assigned: number | null = state ? (isScene && activeStep === 0 ? -1 : state.assignments[i]) : null
            return (
              <circle
                key={i}
                cx={activeXScale(pt[0])}
                cy={activeYScale(pt[1])}
                r={4}
                fill={assigned === null || assigned === -1 ? 'var(--ink-soft)' : classColor(assigned)}
                fillOpacity={0.75}
                stroke="white"
                strokeWidth={0.8}
              />
            )
          })}

          {/* Centroids from algorithm */}
          {state && state.centroids.map((c, i) => (
            <path
              key={i}
              d={StarPath(activeXScale(c[0]), activeYScale(c[1]), 8)}
              fill={classColor(i)}
              stroke="var(--ink)"
              strokeWidth={1.5}
            />
          ))}

          {/* User-placed centroids (before algorithm runs) */}
          {!isScene && interactMode === 'place-centroid' && userCentroids.length < activeK && userCentroids.map((c, i) => (
            <path
              key={`uc-${i}`}
              d={DiamondPath(activeXScale(c[0]), activeYScale(c[1]), 10)}
              fill={classColor(i)}
              stroke="var(--ink)"
              strokeWidth={1.5}
              fillOpacity={0.8}
            />
          ))}
        </g>
      </svg>

      {state && (
        <div style={{ marginTop: '0.5rem', fontFamily: 'var(--font-mono)', fontSize: 'var(--step--1)', color: 'var(--ink-soft)', display: 'flex', gap: '1rem' }}>
          <span>WCSS: {state.wcss.toFixed(2)}</span>
          <span>Iter: {activeStep}/{maxStep}</span>
          {state.converged && <span style={{ color: 'var(--accent)' }}>Converged</span>}
        </div>
      )}

      {!isScene && elbow && interactMode === 'run' && (
        <div style={{ marginTop: '1rem' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--step--1)', color: 'var(--ink-soft)', marginBottom: '0.25rem' }}>Elbow (WCSS by k)</div>
          <svg width={W} height={60} role="img" aria-label="Elbow chart">
            {elbow.map((wcss, i) => {
              const bw = 28, gap = 8
              const x = MARGIN.left + i * (bw + gap)
              const bh = (wcss / elbowMax) * 44
              return (
                <g key={i}>
                  <rect
                    x={x} y={56 - bh} width={bw} height={bh}
                    fill={i + 1 === playK ? 'var(--accent)' : 'var(--rule)'}
                    rx={2}
                  />
                  <text x={x + bw / 2} y={56 + 10} textAnchor="middle" fontSize={9} fill="var(--ink-soft)" fontFamily="var(--font-mono)">
                    {i + 1}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      )}
    </div>
  )
}
