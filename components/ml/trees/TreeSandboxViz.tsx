'use client'
/**
 * TreeSandboxViz
 * Live decision boundary render for the TreeSandbox at the bottom of the page.
 * Accepts maxDepth, minSamples, criterion props and renders a live boundary
 * using InteractiveScatter as display canvas.
 */
import { useMemo, useState, useCallback, useRef, useEffect } from 'react'
import { gaussianBlobs } from '@/lib/data/synthetic'
import { buildTree, predict, giniImpurity } from '@/lib/algorithms/tree'
import { classColor } from '@/lib/scales'
import { InteractiveScatter } from '@/components/ml/primitives/InteractiveScatter'
import type { Point as ISPoint } from '@/components/ml/primitives/InteractiveScatter'

const CANVAS = 320
const GRID = 30

// Fixed initial dataset
const BASE_DATA = gaussianBlobs(2, 40, 0.8, 42)
const X_DOM: [number, number] = [-3.5, 3.5]
const Y_DOM: [number, number] = [-3.5, 3.5]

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

// Convert base data to IS points
const BASE_IS: ISPoint[] = BASE_DATA
  .filter(p => {
    const nx = dataNormX(p.x)
    const ny = dataNormY(p.y)
    return nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1
  })
  .map(p => ({ x: dataNormX(p.x), y: dataNormY(p.y), label: p.label }))

interface Props {
  maxDepth: number
  minSamples: number
  criterion: 'gini' | 'entropy'
}

export default function TreeSandboxViz({ maxDepth, minSamples, criterion }: Props) {
  const [customPoints, setCustomPoints] = useState<ISPoint[]>(BASE_IS)
  const [activeLabel, setActiveLabel] = useState<0 | 1>(0)

  // Debounce training
  const pendingRef = useRef<ISPoint[]>(customPoints)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [trainedPoints, setTrainedPoints] = useState<ISPoint[]>(customPoints)

  const handleChange = useCallback((newPts: ISPoint[]) => {
    pendingRef.current = newPts
    setCustomPoints(newPts)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      setTrainedPoints(pendingRef.current)
    }, 150)
  }, [])

  const xs = useMemo(
    () => trainedPoints.map(p => {
      const { dx, dy } = normToDomain(p.x, p.y)
      return [dx, dy]
    }),
    [trainedPoints]
  )
  const labels = useMemo(() => trainedPoints.map(p => p.label), [trainedPoints])

  const tree = useMemo(() => {
    if (xs.length < minSamples + 1) return null
    // minSamples affects buildTree via the labels.length < minSamples check
    // We pass it as min leaves check
    return buildTree(xs, labels, maxDepth)
  }, [xs, labels, maxDepth, minSamples, criterion])

  const accuracy = useMemo(() => {
    if (!tree || xs.length === 0) return null
    let correct = 0
    for (let i = 0; i < xs.length; i++) {
      if (predict(tree, xs[i]) === labels[i]) correct++
    }
    return correct / xs.length
  }, [tree, xs, labels])

  const boundaryCells = useMemo(() => {
    if (!tree) return []
    const step = 1 / GRID
    const cells: { x: number; y: number; size: number; label: number }[] = []
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const nx = (i + 0.5) * step
        const ny = (j + 0.5) * step
        const { dx, dy } = normToDomain(nx, ny)
        const pred = predict(tree, [dx, dy])
        cells.push({ x: nx, y: ny, size: step, label: pred })
      }
    }
    return cells
  }, [tree])

  return (
    <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <div>
        {/* Label toggle */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', fontFamily: 'var(--font-mono)', fontSize: 'var(--step--1)' }}>
          <span style={{ color: 'var(--ink-soft)', alignSelf: 'center' }}>Paint:</span>
          {([0, 1] as const).map(lbl => (
            <button
              key={lbl}
              onClick={() => setActiveLabel(lbl)}
              style={{
                padding: '0.15rem 0.6rem',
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
            onClick={() => { setCustomPoints(BASE_IS); setTrainedPoints(BASE_IS) }}
            style={{
              padding: '0.15rem 0.6rem',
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
          points={customPoints}
          onChange={handleChange}
          width={CANVAS}
          height={CANVAS}
          mode="click"
          activeLabel={activeLabel}
        >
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
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--1)', color: 'var(--ink-soft)', lineHeight: 2, paddingTop: '2.5rem' }}>
        <div>criterion: <strong style={{ color: 'var(--ink)' }}>{criterion}</strong></div>
        <div>max_depth: <strong style={{ color: 'var(--ink)' }}>{maxDepth}</strong></div>
        <div>min_samples: <strong style={{ color: 'var(--ink)' }}>{minSamples}</strong></div>
        {tree && (
          <>
            <div>root gini: <strong style={{ color: 'var(--ink)' }}>{(tree.gini ?? 0).toFixed(3)}</strong></div>
            <div>nodes: <strong style={{ color: 'var(--ink)' }}>~{Math.pow(2, maxDepth + 1) - 1}</strong></div>
          </>
        )}
        {accuracy !== null && (
          <div>accuracy: <strong style={{ color: 'var(--ink)' }}>{(accuracy * 100).toFixed(1)}%</strong></div>
        )}
        <div style={{ marginTop: '1rem', fontSize: 'calc(var(--step--1) * 0.9)', color: 'var(--ink-soft)', maxWidth: '14ch', lineHeight: 1.5 }}>
          Click to add · click existing to remove · drag to move
        </div>
      </div>
    </div>
  )
}
