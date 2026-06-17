'use client'
/**
 * NEstimatorsSlider
 * Slider for n_estimators (1–100) that re-runs the Random Forest with
 * that many trees and updates the decision boundary live.
 */
import { useMemo, useState } from 'react'
import { gaussianBlobs } from '@/lib/data/synthetic'
import { trainRandomForest, predictBagging } from '@/lib/algorithms/ensemble'
import { predict } from '@/lib/algorithms/tree'
import { classColor } from '@/lib/scales'

const CANVAS = 300
const GRID = 30

// Fixed dataset — same seed as other RF widgets
const DATA = gaussianBlobs(2, 40, 0.8, 42)
const XS = DATA.map(p => [p.x, p.y])
const LABELS = DATA.map(p => p.label)

const xVals = XS.map(x => x[0])
const yVals = XS.map(x => x[1])
const pad = 0.4
const X_DOM: [number, number] = [Math.min(...xVals) - pad, Math.max(...xVals) + pad]
const Y_DOM: [number, number] = [Math.min(...yVals) - pad, Math.max(...yVals) + pad]

function normToDomain(nx: number, ny: number) {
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

export default function NEstimatorsSlider() {
  const [nEstimators, setNEstimators] = useState(10)

  // Precompute boundary for current n_estimators
  const { cells, oobAcc } = useMemo(() => {
    const model = trainRandomForest(XS, LABELS, nEstimators, undefined, 4, 42)
    const step = 1 / GRID
    const cells: { x: number; y: number; size: number; label: number }[] = []
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const nx = (i + 0.5) * step
        const ny = (j + 0.5) * step
        const { dx, dy } = normToDomain(nx, ny)
        const pred = predictBagging(model, [dx, dy])
        cells.push({ x: nx, y: ny, size: step, label: pred })
      }
    }
    // OOB accuracy approximation
    let correct = 0
    for (let i = 0; i < XS.length; i++) {
      const oobTrees = model.trees.filter((_, ti) => model.oobIndices[ti].includes(i))
      if (oobTrees.length === 0) continue
      const votes = new Map<number, number>()
      for (const tree of oobTrees) {
        const p = predict(tree, XS[i])
        votes.set(p, (votes.get(p) ?? 0) + 1)
      }
      let best = 0, bestCount = -1
      votes.forEach((c, k) => { if (c > bestCount) { bestCount = c; best = k } })
      if (best === LABELS[i]) correct++
    }
    const oobAcc = correct / XS.length
    return { cells, oobAcc }
  }, [nEstimators])

  return (
    <div>
      {/* Slider */}
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.75rem', fontFamily: 'var(--font-display)', fontSize: 'var(--step--1)', flexWrap: 'wrap' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--ink-soft)' }}>
          <span>n_estimators</span>
          <input
            type="range"
            min={1}
            max={100}
            step={1}
            value={nEstimators}
            onChange={e => setNEstimators(+e.target.value)}
            style={{ width: '160px' }}
          />
          <span style={{ minWidth: '3ch', fontFamily: 'var(--font-mono)', color: 'var(--ink)' }}>{nEstimators}</span>
        </label>
      </div>

      {/* Visualization */}
      <div style={{ display: 'inline-flex', gap: '1.5rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div
          style={{
            border: '1px solid var(--rule)',
            borderRadius: 'var(--radius)',
            overflow: 'hidden',
            lineHeight: 0,
          }}
        >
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
                opacity={0.15}
              />
            ))}
            {/* Data points */}
            {DATA.map((pt, i) => (
              <circle
                key={i}
                cx={dataNormX(pt.x) * CANVAS}
                cy={dataNormY(pt.y) * CANVAS}
                r={4.5}
                fill={classColor(pt.label)}
                fillOpacity={0.85}
                stroke="var(--paper)"
                strokeWidth={1.5}
              />
            ))}
          </svg>
        </div>

        {/* Stats */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--1)', color: 'var(--ink-soft)', lineHeight: 2, paddingTop: '0.5rem' }}>
          <div>trees: <strong style={{ color: 'var(--ink)' }}>{nEstimators}</strong></div>
          <div>OOB acc: <strong style={{ color: 'var(--ink)' }}>{(oobAcc * 100).toFixed(1)}%</strong></div>
          <div style={{ marginTop: '1rem', fontSize: 'calc(var(--step--1) * 0.9)', color: 'var(--ink-soft)', maxWidth: '16ch', lineHeight: 1.5 }}>
            Drag the slider to watch the boundary smooth out as more trees vote.
          </div>
        </div>
      </div>
    </div>
  )
}
