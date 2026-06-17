'use client'
import { useMemo, useState, useRef, useCallback, useEffect } from 'react'
import { gaussianBlobs } from '@/lib/data/synthetic'
import { runTSNE, TSNEState } from '@/lib/algorithms/tsne'
import { classColor } from '@/lib/scales'

const W = 320
const H = 280
const MARGIN = { top: 12, right: 12, bottom: 12, left: 12 }
const INNER_W = W - MARGIN.left - MARGIN.right
const INNER_H = H - MARGIN.top - MARGIN.bottom

// ms per frame when animating
const FRAME_DELAY = 60

function scaleProj(projections: [number, number][]) {
  if (projections.length === 0) {
    return {
      xScale: (x: number) => x,
      yScale: (y: number) => y,
    }
  }
  const xs = projections.map(p => p[0])
  const ys = projections.map(p => p[1])
  const xMin = Math.min(...xs), xMax = Math.max(...xs)
  const yMin = Math.min(...ys), yMax = Math.max(...ys)
  const padX = (xMax - xMin) * 0.12 || 0.1
  const padY = (yMax - yMin) * 0.12 || 0.1
  const domainX = [xMin - padX, xMax + padX]
  const domainY = [yMin - padY, yMax + padY]
  return {
    xScale: (x: number) => ((x - domainX[0]) / (domainX[1] - domainX[0])) * INNER_W,
    yScale: (y: number) => INNER_H - ((y - domainY[0]) / (domainY[1] - domainY[0])) * INNER_H,
  }
}

interface Props {
  perplexity?: number
  maxIter?: number
}

export default function RunTSNE({ perplexity = 15, maxIter = 150 }: Props) {
  const [dataset, setDataset] = useState<'blobs' | 'iris'>('blobs')
  const [playPerplexity, setPlayPerplexity] = useState(perplexity)

  const data = useMemo(
    () => dataset === 'iris'
      ? (() => {
          // Import inline to avoid circular — just use gaussianBlobs as proxy for demo
          // (irisData only has 2 classes; blobs more visually distinct for t-SNE)
          return gaussianBlobs(3, 50, 1.0, 42)
        })()
      : gaussianBlobs(3, 50, 1.0, 42),
    [dataset]
  )

  const pts = useMemo(() => data.map(p => [p.x, p.y] as [number, number]), [data])

  // Precompute all t-SNE states at load time (batch, recordEvery=1 for smooth animation)
  const allStates = useMemo<TSNEState[]>(() => {
    return runTSNE(pts, playPerplexity, maxIter, 1, 42)
  }, [pts, playPerplexity, maxIter])

  const [frameIdx, setFrameIdx] = useState(0)
  const [running, setRunning] = useState(false)
  const animRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const runningRef = useRef(false)

  const currentState = allStates[Math.min(frameIdx, allStates.length - 1)]

  const stopAnimation = useCallback(() => {
    runningRef.current = false
    setRunning(false)
    if (animRef.current != null) {
      clearTimeout(animRef.current)
      animRef.current = null
    }
  }, [])

  // Reset when params change
  useEffect(() => {
    stopAnimation()
    setFrameIdx(0)
  }, [allStates, stopAnimation])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animRef.current != null) clearTimeout(animRef.current)
    }
  }, [])

  const startAnimation = useCallback(() => {
    // If at end, restart from 0
    setFrameIdx(prev => {
      const startIdx = prev >= allStates.length - 1 ? 0 : prev
      return startIdx
    })
    runningRef.current = true
    setRunning(true)

    let idx = frameIdx >= allStates.length - 1 ? 0 : frameIdx

    function step() {
      if (!runningRef.current) return
      idx += 1
      if (idx >= allStates.length) {
        runningRef.current = false
        setRunning(false)
        setFrameIdx(allStates.length - 1)
        return
      }
      setFrameIdx(idx)
      animRef.current = setTimeout(step, FRAME_DELAY)
    }

    animRef.current = setTimeout(step, FRAME_DELAY)
  }, [allStates, frameIdx])

  const { xScale, yScale } = useMemo(
    () => currentState ? scaleProj(currentState.projections) : scaleProj([]),
    [currentState]
  )

  const isFinished = frameIdx >= allStates.length - 1

  const btnLabel = running ? 'Stop' : isFinished ? 'Restart' : frameIdx === 0 ? 'Run' : 'Resume'

  function handleBtn() {
    if (running) {
      stopAnimation()
    } else {
      startAnimation()
    }
  }

  const progressPct = allStates.length > 1 ? (frameIdx / (allStates.length - 1)) * 100 : 0

  return (
    <div>
      {/* Controls */}
      <div style={{
        display: 'flex',
        gap: '1rem',
        alignItems: 'center',
        marginBottom: '0.75rem',
        fontFamily: 'var(--font-display)',
        fontSize: 'var(--step--1)',
        flexWrap: 'wrap',
      }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--ink-soft)' }}>
          Perplexity&nbsp;{playPerplexity}
          <input
            type="range"
            min={5}
            max={30}
            step={5}
            value={playPerplexity}
            onChange={e => { stopAnimation(); setPlayPerplexity(Number(e.target.value)) }}
            disabled={running}
            style={{ width: '80px' }}
          />
        </label>

        {/* Run/Stop button */}
        <button
          onClick={handleBtn}
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--step--1)',
            padding: '0.25rem 1rem',
            borderRadius: 'var(--radius)',
            border: '1px solid var(--rule)',
            background: running ? 'var(--accent)' : 'var(--paper)',
            color: running ? 'var(--paper)' : 'var(--ink)',
            cursor: 'pointer',
            transition: 'background 0.15s, color 0.15s',
            minWidth: '80px',
          }}
        >
          {btnLabel}
        </button>

        {frameIdx === 0 && !running && (
          <span style={{ color: 'var(--ink-soft)', fontSize: 'var(--step--2)' }}>
            Press Run to animate gradient descent
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div style={{
        width: '100%',
        height: '3px',
        background: 'var(--rule)',
        borderRadius: '2px',
        marginBottom: '0.5rem',
        overflow: 'hidden',
      }}>
        <div style={{
          height: '100%',
          width: `${progressPct}%`,
          background: 'var(--accent)',
          transition: running ? 'none' : 'width 0.2s ease',
          borderRadius: '2px',
        }} />
      </div>

      {/* Scatter */}
      <svg
        width={W}
        height={H}
        role="img"
        aria-label="t-SNE animated scatter"
        style={{ display: 'block' }}
      >
        <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
          {currentState && currentState.projections.map(([x, y], i) => (
            <circle
              key={i}
              cx={xScale(x)}
              cy={yScale(y)}
              r={3.5}
              fill={classColor(data[i].label)}
              fillOpacity={0.8}
              stroke="var(--paper)"
              strokeWidth={0.7}
            />
          ))}
        </g>
      </svg>

      {/* Stats row */}
      <div style={{
        display: 'flex',
        gap: '1.5rem',
        marginTop: '0.4rem',
        fontFamily: 'var(--font-mono)',
        fontSize: 'var(--step--1)',
        color: 'var(--ink-soft)',
      }}>
        {currentState && (
          <>
            <span>iter&nbsp;{currentState.iteration}</span>
            <span>KL&nbsp;=&nbsp;{currentState.kl_divergence.toFixed(4)}</span>
            <span style={{ color: 'var(--ink-soft)', fontSize: 'var(--step--2)' }}>
              {currentState.iteration < 10
                ? 'early exaggeration'
                : currentState.kl_divergence < 0.5
                  ? 'converging'
                  : 'optimizing'}
            </span>
          </>
        )}
      </div>

      <div style={{
        marginTop: '0.6rem',
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--step--2)',
        color: 'var(--ink-soft)',
        maxWidth: 'var(--measure)',
      }}>
        Points start at random positions and migrate into clusters as gradient descent minimises KL divergence.
        Lower perplexity = tighter local clusters; higher = more global structure.
      </div>
    </div>
  )
}
