'use client'
/**
 * TreeVsForestCompare
 * BeforeAfterCompare showing a single deep decision tree (overfit, jagged) vs
 * a 100-tree Random Forest (smooth, generalised) on gaussianBlobs data.
 */
import { useMemo } from 'react'
import { gaussianBlobs } from '@/lib/data/synthetic'
import { buildTree, predict } from '@/lib/algorithms/tree'
import { trainRandomForest, predictBagging } from '@/lib/algorithms/ensemble'
import { classColor } from '@/lib/scales'
import { BeforeAfterCompare } from '@/components/ml/primitives/BeforeAfterCompare'

const CANVAS = 260
const GRID = 30

// Fixed dataset
const DATA = gaussianBlobs(2, 50, 0.9, 7)
const XS = DATA.map(p => [p.x, p.y])
const LABELS = DATA.map(p => p.label)

// Compute domain extents once
const xVals = XS.map(x => x[0])
const yVals = XS.map(x => x[1])
const pad = 0.5
const X_DOM: [number, number] = [Math.min(...xVals) - pad, Math.max(...xVals) + pad]
const Y_DOM: [number, number] = [Math.min(...yVals) - pad, Math.max(...yVals) + pad]

function normToXY(nx: number, ny: number) {
  return {
    dx: X_DOM[0] + nx * (X_DOM[1] - X_DOM[0]),
    dy: Y_DOM[0] + (1 - ny) * (Y_DOM[1] - Y_DOM[0]),
  }
}

function dataNormX(x: number) {
  return (x - X_DOM[0]) / (X_DOM[1] - X_DOM[0])
}
function dataNormY(y: number) {
  return 1 - (y - Y_DOM[0]) / (Y_DOM[1] - Y_DOM[0])
}

interface BoundaryProps {
  cells: { x: number; y: number; size: number; label: number }[]
}

function BoundaryViz({ cells }: BoundaryProps) {
  return (
    <svg width={CANVAS} height={CANVAS} style={{ display: 'block' }}>
      {/* Boundary cells */}
      {cells.map((cell, i) => (
        <rect
          key={i}
          x={(cell.x - cell.size / 2) * CANVAS}
          y={(cell.y - cell.size / 2) * CANVAS}
          width={cell.size * CANVAS}
          height={cell.size * CANVAS}
          fill={classColor(cell.label)}
          opacity={0.18}
        />
      ))}
      {/* Data points */}
      {DATA.map((pt, i) => (
        <circle
          key={i}
          cx={dataNormX(pt.x) * CANVAS}
          cy={dataNormY(pt.y) * CANVAS}
          r={4}
          fill={classColor(pt.label)}
          fillOpacity={0.85}
          stroke="var(--paper)"
          strokeWidth={1.5}
        />
      ))}
    </svg>
  )
}

export default function TreeVsForestCompare() {
  // Single deep tree (depth 8 — will overfit / produce jagged boundary)
  const treeCells = useMemo(() => {
    const tree = buildTree(XS, LABELS, 8)
    const step = 1 / GRID
    const cells: { x: number; y: number; size: number; label: number }[] = []
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const nx = (i + 0.5) * step
        const ny = (j + 0.5) * step
        const { dx, dy } = normToXY(nx, ny)
        const pred = predict(tree, [dx, dy])
        cells.push({ x: nx, y: ny, size: step, label: pred })
      }
    }
    return cells
  }, [])

  // 100-tree Random Forest
  const forestCells = useMemo(() => {
    const model = trainRandomForest(XS, LABELS, 100, undefined, 5, 42)
    const step = 1 / GRID
    const cells: { x: number; y: number; size: number; label: number }[] = []
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const nx = (i + 0.5) * step
        const ny = (j + 0.5) * step
        const { dx, dy } = normToXY(nx, ny)
        const pred = predictBagging(model, [dx, dy])
        cells.push({ x: nx, y: ny, size: step, label: pred })
      }
    }
    return cells
  }, [])

  return (
    <BeforeAfterCompare
      beforeLabel="Single tree  depth=8  (overfit)"
      afterLabel="Random Forest  n=100  (generalised)"
      height={CANVAS + 8}
      before={<BoundaryViz cells={treeCells} />}
      afterContent={<BoundaryViz cells={forestCells} />}
    />
  )
}
