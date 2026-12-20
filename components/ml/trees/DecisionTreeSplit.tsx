'use client'
import { useMemo, useState, useCallback, useRef, useEffect } from 'react'
import * as d3 from 'd3'
import { gaussianBlobs } from '@/lib/data/synthetic'
import { irisData as irisPoints } from '@/lib/data/real'
import { buildTree, predict, giniImpurity } from '@/lib/algorithms/tree'
import { classColor } from '@/lib/scales'
import type { Point } from '@/lib/data/synthetic'
import { InteractiveScatter } from '@/components/ml/primitives/InteractiveScatter'
import type { Point as ISPoint } from '@/components/ml/primitives/InteractiveScatter'

const W = 320, H = 280
const MARGIN = { top: 16, right: 16, bottom: 28, left: 32 }
const INNER_W = W - MARGIN.left - MARGIN.right
const INNER_H = H - MARGIN.top - MARGIN.bottom

interface Props {
  progress?: number          // 0→1 for scene mode
  dataset?: 'blobs' | 'iris'
  maxDepth?: number          // override for playground
}

/** Convert synthetic Point (domain space) to InteractiveScatter's 0-1 norm space */
function toISPoint(pt: Point, xScale: d3.ScaleLinear<number, number>, yScale: d3.ScaleLinear<number, number>): ISPoint {
  return {
    x: xScale(pt.x) / INNER_W,
    y: 1 - yScale(pt.y) / INNER_H, // y is flipped (svg top=0)
    label: pt.label,
  }
}

/** Convert IS norm point back to domain space */
function fromISPoint(pt: ISPoint, xDom: [number, number], yDom: [number, number]): Point {
  return {
    x: xDom[0] + pt.x * (xDom[1] - xDom[0]),
    y: yDom[0] + (1 - pt.y) * (yDom[1] - yDom[0]),
    label: pt.label,
  }
}

export default function DecisionTreeSplit({ progress, dataset = 'blobs', maxDepth: depthOverride }: Props) {
  const isScene = progress !== undefined

  // Scene: map progress to depth 0→3
  const sceneDepth = isScene ? Math.floor(progress * 4) : undefined

  const [playDepth, setPlayDepth] = useState(2)
  const [playDataset, setPlayDataset] = useState<'blobs' | 'iris'>('blobs')
  const [activeLabel, setActiveLabel] = useState<0 | 1>(0)
  const [customPoints, setCustomPoints] = useState<ISPoint[] | null>(null)

  const activeDataset = isScene ? dataset : playDataset
  const activeDepth = isScene ? (sceneDepth ?? 0) : depthOverride ?? playDepth

  const baseData: Point[] = useMemo(
    () => activeDataset === 'iris' ? irisPoints : gaussianBlobs(2, 40, 0.8, 42),
    [activeDataset]
  )

  // Compute domain extents from base data (stable)
  const { xDom, yDom, xScale, yScale } = useMemo(() => {
    const xExtent = d3.extent(baseData, p => p.x) as [number, number]
    const yExtent = d3.extent(baseData, p => p.y) as [number, number]
    const pad = 0.4
    const xDom: [number, number] = [xExtent[0] - pad, xExtent[1] + pad]
    const yDom: [number, number] = [yExtent[0] - pad, yExtent[1] + pad]
    return {
      xDom,
      yDom,
      xScale: d3.scaleLinear().domain(xDom).range([0, INNER_W]),
      yScale: d3.scaleLinear().domain(yDom).range([INNER_H, 0]),
    }
  }, [baseData])

  // The IS points start from baseData and can be user-edited (playground only)
  const baseISPoints = useMemo(
    () => baseData.map(p => toISPoint(p, xScale, yScale)),
    [baseData, xScale, yScale]
  )

  // Initialize customPoints when dataset changes (reset user edits)
  useEffect(() => {
    setCustomPoints(null) // eslint-disable-line react-hooks/set-state-in-effect
  }, [activeDataset])

  const displayISPoints = customPoints ?? baseISPoints

  // Convert IS points back to domain for ML
  const domainPoints = useMemo(
    () => displayISPoints.map(p => fromISPoint(p, xDom, yDom)),
    [displayISPoints, xDom, yDom]
  )

  // Debounce training so drag feels smooth
  const pendingPointsRef = useRef<ISPoint[]>(displayISPoints)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [trainedPoints, setTrainedPoints] = useState<ISPoint[]>(displayISPoints)

  const handleChange = useCallback((newPts: ISPoint[]) => {
    pendingPointsRef.current = newPts
    setCustomPoints(newPts)
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    debounceTimerRef.current = setTimeout(() => {
      setTrainedPoints(pendingPointsRef.current)
    }, 150)
  }, [])

  // Keep trainedPoints in sync when customPoints is reset (dataset change)
  useEffect(() => {
    setTrainedPoints(displayISPoints) // eslint-disable-line react-hooks/set-state-in-effect
  }, [baseISPoints]) // eslint-disable-line react-hooks/exhaustive-deps

  const trainDomainPoints = useMemo(
    () => trainedPoints.map(p => fromISPoint(p, xDom, yDom)),
    [trainedPoints, xDom, yDom]
  )

  const xs = useMemo(() => trainDomainPoints.map(p => [p.x, p.y]), [trainDomainPoints])
  const labels = useMemo(() => trainDomainPoints.map(p => p.label), [trainDomainPoints])

  const tree = useMemo(() => {
    if (activeDepth === 0 || xs.length < 4) return null
    return buildTree(xs, labels, activeDepth)
  }, [xs, labels, activeDepth])

  // Accuracy readout
  const accuracy = useMemo(() => {
    if (!tree || xs.length === 0) return null
    let correct = 0
    for (let i = 0; i < xs.length; i++) {
      if (predict(tree, xs[i]) === labels[i]) correct++
    }
    return correct / xs.length
  }, [tree, xs, labels])

  // Generate background regions — in IS 0-1 space (30×30 grid)
  const GRID = 30
  const boundaryCells = useMemo(() => {
    if (!tree) return []
    const cells: { x: number; y: number; size: number; label: number }[] = []
    const step = 1 / GRID
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const normX = (i + 0.5) * step
        const normY = (j + 0.5) * step
        // Convert norm → domain
        const dx = xDom[0] + normX * (xDom[1] - xDom[0])
        const dy = yDom[0] + (1 - normY) * (yDom[1] - yDom[0])
        const pred = predict(tree, [dx, dy])
        cells.push({ x: normX, y: normY, size: step, label: pred })
      }
    }
    return cells
  }, [tree, xDom, yDom])

  // --- Scene rendering (legacy SVG, no interactivity) ---
  if (isScene) {
    const sceneXs = baseData.map(p => [p.x, p.y])
    const sceneLabels = baseData.map(p => p.label)
    const sceneTree = activeDepth > 0 ? buildTree(sceneXs, sceneLabels, activeDepth) : null
    const SGRID = 40
    const sceneCells: { x: number; y: number; w: number; h: number; label: number }[] = []
    if (sceneTree) {
      const stepX = (xDom[1] - xDom[0]) / SGRID
      const stepY = (yDom[1] - yDom[0]) / SGRID
      for (let i = 0; i < SGRID; i++) {
        for (let j = 0; j < SGRID; j++) {
          const cx = xDom[0] + (i + 0.5) * stepX
          const cy = yDom[0] + (j + 0.5) * stepY
          const pred = predict(sceneTree, [cx, cy])
          sceneCells.push({
            x: xScale(cx - stepX / 2),
            y: yScale(cy + stepY / 2),
            w: xScale(cx + stepX / 2) - xScale(cx - stepX / 2),
            h: yScale(cy - stepY / 2) - yScale(cy + stepY / 2),
            label: pred,
          })
        }
      }
    }

    return (
      <div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--step--1)', color: 'var(--ink-soft)', marginBottom: '0.5rem' }}>
          Max depth: {activeDepth}
        </div>
        <svg width={W} height={H} role="img" aria-label="Decision tree boundary visualization">
          <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
            {sceneCells.map((cell, i) => (
              <rect
                key={i}
                x={cell.x} y={cell.y} width={cell.w} height={cell.h}
                fill={classColor(cell.label)}
                opacity={0.12}
              />
            ))}
            <line x1={0} y1={INNER_H} x2={INNER_W} y2={INNER_H} stroke="var(--rule)" />
            <line x1={0} y1={0} x2={0} y2={INNER_H} stroke="var(--rule)" />
            {baseData.map((pt, i) => (
              <circle
                key={i}
                cx={xScale(pt.x)}
                cy={yScale(pt.y)}
                r={4}
                fill={classColor(pt.label)}
                fillOpacity={0.8}
                stroke="white"
                strokeWidth={1}
              />
            ))}
          </g>
        </svg>
        {sceneTree && (
          <div style={{ marginTop: '0.5rem', fontFamily: 'var(--font-mono)', fontSize: 'var(--step--1)', color: 'var(--ink-soft)' }}>
            Root gini: {(sceneTree.gini ?? 0).toFixed(3)} &nbsp;|&nbsp; Samples: {sceneTree.samples}
          </div>
        )}
      </div>
    )
  }

  // --- Playground rendering with InteractiveScatter ---
  const CANVAS = 300

  return (
    <div>
      {/* Controls */}
      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', marginBottom: '0.75rem', fontFamily: 'var(--font-display)', fontSize: 'var(--step--1)', flexWrap: 'wrap' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--ink-soft)' }}>
          Depth
          <input
            type="range" min={0} max={5} value={playDepth}
            onChange={e => setPlayDepth(+e.target.value)}
            style={{ width: '80px' }}
          />
          <span style={{ minWidth: '1.5ch' }}>{playDepth}</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--ink-soft)' }}>
          Dataset
          <select
            value={playDataset}
            onChange={e => { setPlayDataset(e.target.value as 'blobs' | 'iris'); setCustomPoints(null) }}
            style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--1)', border: '1px solid var(--rule)', borderRadius: '4px', padding: '0.1rem 0.3rem' }}
          >
            <option value="blobs">Gaussian blobs</option>
            <option value="iris">Iris (setosa vs versicolor)</option>
          </select>
        </label>
      </div>

      {/* Label toggle + canvas */}
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div>
          {/* Active label toggle */}
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', fontFamily: 'var(--font-mono)', fontSize: 'var(--step--1)' }}>
            <span style={{ color: 'var(--ink-soft)', alignSelf: 'center' }}>Paint:</span>
            {([0, 1] as const).map(lbl => (
              <button
                key={lbl}
                onClick={() => setActiveLabel(lbl)}
                style={{
                  padding: '0.15rem 0.6rem',
                  minHeight: '2.75rem',
                  borderRadius: 'var(--radius)',
                  border: activeLabel === lbl ? `2px solid ${classColor(lbl)}` : '2px solid var(--rule)',
                  background: activeLabel === lbl ? classColor(lbl) : 'transparent',
                  color: activeLabel === lbl ? 'var(--paper)' : 'var(--ink-soft)',
                  cursor: 'pointer',
                  fontSize: 'var(--step--1)',
                  fontFamily: 'var(--font-mono)',
                  transition: 'all 0.1s',
                }}
              >
                Class {lbl}
              </button>
            ))}
            <button
              onClick={() => { setCustomPoints(null) }}
              style={{
                padding: '0.15rem 0.6rem',
                minHeight: '2.75rem',
                borderRadius: 'var(--radius)',
                border: '2px solid var(--rule)',
                background: 'transparent',
                color: 'var(--ink-soft)',
                cursor: 'pointer',
                fontSize: 'var(--step--1)',
                fontFamily: 'var(--font-mono)',
              }}
            >
              Reset
            </button>
          </div>

          <InteractiveScatter
            points={displayISPoints}
            onChange={handleChange}
            width={CANVAS}
            height={CANVAS}
            mode="click"
            activeLabel={activeLabel}
          >
            {/* Decision boundary overlay — SVG rects in norm space */}
            {boundaryCells.map((cell, i) => (
              <rect
                key={i}
                x={(cell.x - cell.size / 2) * CANVAS}
                y={(cell.y - cell.size / 2) * CANVAS}
                width={cell.size * CANVAS}
                height={cell.size * CANVAS}
                fill={classColor(cell.label)}
                opacity={0.15}
                style={{ pointerEvents: 'none' }}
              />
            ))}
          </InteractiveScatter>
        </div>

        {/* Live stats */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--1)', color: 'var(--ink-soft)', lineHeight: 2, paddingTop: '2rem' }}>
          {tree ? (
            <>
              <div>Root gini: <strong style={{ color: 'var(--ink)' }}>{(tree.gini ?? 0).toFixed(3)}</strong></div>
              <div>Samples: <strong style={{ color: 'var(--ink)' }}>{tree.samples}</strong></div>
              {accuracy !== null && (
                <div>Accuracy: <strong style={{ color: 'var(--ink)' }}>{(accuracy * 100).toFixed(1)}%</strong></div>
              )}
              <div>Depth: <strong style={{ color: 'var(--ink)' }}>{playDepth}</strong></div>
              <div style={{ marginTop: '1rem', fontSize: 'calc(var(--step--1) * 0.9)', color: 'var(--ink-soft)', maxWidth: '14ch', lineHeight: 1.5 }}>
                Click to add points. Click existing to remove. Drag to move.
              </div>
            </>
          ) : (
            <div style={{ color: 'var(--ink-soft)' }}>depth = 0<br />no split</div>
          )}
        </div>
      </div>
    </div>
  )
}
