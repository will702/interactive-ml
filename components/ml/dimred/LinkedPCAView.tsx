'use client'
import { useMemo, useCallback, useState } from 'react'
import dynamic from 'next/dynamic'
import { runPCA3D } from '@/lib/algorithms/pca'

// The 3D cluster data (same as PointCloud3D so points match)
function seededRand(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    return (s >>> 0) / 0xffffffff
  }
}

function generateClusters3D(): { pos: [number, number, number]; cluster: number }[] {
  const rng = seededRand(12345)
  const centers: [number, number, number][] = [[1, 1, 1], [-1, -1, 0], [0, 1, -1]]
  const out: { pos: [number, number, number]; cluster: number }[] = []
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < 20; i++) {
      out.push({
        pos: [
          centers[c][0] + (rng() - 0.5) * 1.2,
          centers[c][1] + (rng() - 0.5) * 1.2,
          centers[c][2] + (rng() - 0.5) * 1.2,
        ],
        cluster: c,
      })
    }
  }
  return out
}

const POINTS_3D = generateClusters3D()
const CLUSTER_COLORS = ['oklch(0.55 0.18 25)', 'oklch(0.5 0.15 220)', 'oklch(0.55 0.16 140)']

// Simple 2D scatter for PCA projection — no D3 dependency, normalized coords
interface Scatter2DProps {
  projections: [number, number][]
  colors: string[]
  width?: number
  height?: number
  explainedVariance?: [number, number]
}

function Scatter2D({ projections, colors, width = 280, height = 240, explainedVariance }: Scatter2DProps) {
  const { pts, xMin, xMax, yMin, yMax } = useMemo(() => {
    if (projections.length === 0) return { pts: [], xMin: -1, xMax: 1, yMin: -1, yMax: 1 }
    const xs = projections.map(p => p[0])
    const ys = projections.map(p => p[1])
    const xMin = Math.min(...xs), xMax = Math.max(...xs)
    const yMin = Math.min(...ys), yMax = Math.max(...ys)
    return { pts: projections, xMin, xMax, yMin, yMax }
  }, [projections])

  const margin = 16
  const inner_w = width - margin * 2
  const inner_h = height - margin * 2

  function px(x: number) {
    const range = xMax - xMin || 1
    return margin + ((x - xMin) / range) * inner_w
  }
  function py(y: number) {
    const range = yMax - yMin || 1
    return margin + inner_h - ((y - yMin) / range) * inner_h
  }

  return (
    <div>
      <svg width={width} height={height} role="img" aria-label="PCA 2D projection">
        {/* Border */}
        <rect
          x={margin} y={margin}
          width={inner_w} height={inner_h}
          fill="none" stroke="var(--rule)" strokeWidth={0.8} rx={2}
        />
        {/* Axis labels */}
        <text
          x={margin + inner_w / 2} y={height - 2}
          textAnchor="middle" fontSize={11} fill="var(--ink-soft)"
          fontFamily="var(--font-display)"
        >
          PC1{explainedVariance ? ` (${(explainedVariance[0] * 100).toFixed(0)}%)` : ''}
        </text>
        <text
          x={8} y={margin + inner_h / 2}
          textAnchor="middle" fontSize={11} fill="var(--ink-soft)"
          fontFamily="var(--font-display)"
          transform={`rotate(-90, 8, ${margin + inner_h / 2})`}
        >
          PC2{explainedVariance ? ` (${(explainedVariance[1] * 100).toFixed(0)}%)` : ''}
        </text>
        {/* Points */}
        {pts.map(([x, y], i) => (
          <circle
            key={i}
            cx={px(x)} cy={py(y)}
            r={3.5}
            fill={colors[i] ?? 'var(--ink-soft)'}
            fillOpacity={0.8}
            stroke="var(--paper)" strokeWidth={0.8}
          />
        ))}
      </svg>
    </div>
  )
}

// Lazy-load PointCloud3D (R3F, client-only)
const PointCloud3D = dynamic(() => import('@/components/r3f/PointCloud3D'), { ssr: false })

export default function LinkedPCAView() {
  const pts3D = useMemo(() => POINTS_3D.map(p => p.pos), [])
  const colors = useMemo(() => POINTS_3D.map(p => CLUSTER_COLORS[p.cluster]), [])

  const [pca, setPca] = useState(() => runPCA3D(pts3D))
  const [lastUpdated, setLastUpdated] = useState(0)

  const handleUpdate = useCallback(() => {
    setPca(runPCA3D(pts3D))
    setLastUpdated(Date.now())
  }, [pts3D])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <p style={{
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--step--1)',
        color: 'var(--ink-soft)',
        maxWidth: 'var(--measure)',
        margin: 0,
      }}>
        <strong style={{ color: 'var(--ink)' }}>Orbit the 3D view</strong> to see the same data from different angles.
        PCA finds the 2D projection that captures the most variance — shown on the right.
        The colored axes (red, blue, green) are the principal component directions.
      </p>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr auto 1fr',
        gap: '0',
        alignItems: 'center',
        width: '100%',
      }}>
        {/* 3D view */}
        <div>
          <div style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--step--2)',
            color: 'var(--ink-soft)',
            marginBottom: '0.4rem',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}>
            3D — orbit to explore
          </div>
          <PointCloud3D />
        </div>

        {/* Divider + Update button */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '0 1.25rem',
        }}>
          <div style={{
            width: '1px',
            height: '40px',
            background: 'var(--rule)',
          }} />
          <button
            onClick={handleUpdate}
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--step--2)',
              color: 'var(--ink)',
              background: 'var(--paper)',
              border: '1px solid var(--rule)',
              borderRadius: 'var(--radius)',
              padding: '0.35rem 0.75rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              letterSpacing: '0.03em',
            }}
            title="Recompute PCA projection"
          >
            Update →
          </button>
          <div style={{
            width: '1px',
            height: '40px',
            background: 'var(--rule)',
          }} />
        </div>

        {/* 2D PCA projection */}
        <div>
          <div style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--step--2)',
            color: 'var(--ink-soft)',
            marginBottom: '0.4rem',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}>
            PCA projection (2D)
          </div>
          <div style={{
            border: '1px solid var(--rule)',
            borderRadius: 'var(--radius)',
            background: 'var(--paper)',
            padding: '4px',
            display: 'inline-block',
          }}>
            <Scatter2D
              projections={pca.projections}
              colors={colors}
              explainedVariance={pca.explainedVariance}
            />
          </div>
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 'var(--step--2)',
            color: 'var(--ink-soft)',
            marginTop: '0.3rem',
          }}>
            {lastUpdated > 0
              ? `PC1+PC2: ${((pca.explainedVariance[0] + pca.explainedVariance[1]) * 100).toFixed(1)}% variance preserved`
              : `PC1+PC2: ${((pca.explainedVariance[0] + pca.explainedVariance[1]) * 100).toFixed(1)}% variance`
            }
          </div>
        </div>
      </div>

      <div style={{
        fontFamily: 'var(--font-mono)',
        fontSize: 'var(--step--2)',
        color: 'var(--ink-soft)',
        borderTop: '1px solid var(--rule)',
        paddingTop: '0.6rem',
      }}>
        PCA does not care about your viewpoint — it always finds the statistically optimal 2D projection.
        Orbit to different angles, then click <em>Update</em> to confirm the same projection emerges.
      </div>
    </div>
  )
}
