'use client'
/**
 * ClusterCompare — side-by-side K-Means vs DBSCAN on non-convex data.
 * Uses BeforeAfterCompare to show K-Means (left) vs DBSCAN (right) on
 * the same two-moons dataset — highlighting DBSCAN's advantage on
 * arbitrary-shape clusters.
 */
import { useMemo } from 'react'
import * as d3 from 'd3'
import { twoMoons } from '@/lib/data/synthetic'
import { runKMeans } from '@/lib/algorithms/kmeans'
import { runDBSCAN } from '@/lib/algorithms/dbscan'
import { classColor } from '@/lib/scales'
import { BeforeAfterCompare } from '@/components/ml/primitives/BeforeAfterCompare'

const W = 280, H = 240
const MARGIN = { top: 12, right: 12, bottom: 20, left: 24 }
const INNER_W = W - MARGIN.left - MARGIN.right
const INNER_H = H - MARGIN.top - MARGIN.bottom

function StarPath(cx: number, cy: number, r: number): string {
  const pts: string[] = []
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2
    const ri = i % 2 === 0 ? r : r * 0.45
    pts.push(`${cx + ri * Math.cos(angle)},${cy + ri * Math.sin(angle)}`)
  }
  return `M${pts.join('L')}Z`
}

function useScales(points: [number, number][]) {
  return useMemo(() => {
    const xExtent = d3.extent(points, p => p[0]) as [number, number]
    const yExtent = d3.extent(points, p => p[1]) as [number, number]
    const pad = 0.3
    return {
      xScale: d3.scaleLinear().domain([xExtent[0] - pad, xExtent[1] + pad]).range([0, INNER_W]),
      yScale: d3.scaleLinear().domain([yExtent[0] - pad, yExtent[1] + pad]).range([INNER_H, 0]),
    }
  }, [points])
}

function KMeansPanel({ points }: { points: [number, number][] }) {
  const { xScale, yScale } = useScales(points)
  const result = useMemo(() => {
    const states = runKMeans(points, 2, 20, 42)
    return states[states.length - 1]
  }, [points])

  return (
    <svg width={W} height={H} role="img" aria-label="K-Means on two moons">
      <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
        <line x1={0} y1={INNER_H} x2={INNER_W} y2={INNER_H} stroke="var(--rule)" />
        <line x1={0} y1={0} x2={0} y2={INNER_H} stroke="var(--rule)" />

        {points.map((pt, i) => (
          <circle
            key={i}
            cx={xScale(pt[0])}
            cy={yScale(pt[1])}
            r={3.5}
            fill={classColor(result.assignments[i])}
            fillOpacity={0.75}
            stroke="white"
            strokeWidth={0.6}
          />
        ))}

        {result.centroids.map((c, i) => (
          <path
            key={i}
            d={StarPath(xScale(c[0]), yScale(c[1]), 7)}
            fill={classColor(i)}
            stroke="var(--ink)"
            strokeWidth={1.5}
          />
        ))}
      </g>
      <text x={W / 2} y={H - 2} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)" fill="var(--ink-soft)">
        K-Means (k=2) splits wrong — linear boundary
      </text>
    </svg>
  )
}

function DBSCANPanel({ points }: { points: [number, number][] }) {
  const { xScale, yScale } = useScales(points)
  const result = useMemo(
    () => runDBSCAN(points, 0.35, 4),
    [points]
  )

  return (
    <svg width={W} height={H} role="img" aria-label="DBSCAN on two moons">
      <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
        <line x1={0} y1={INNER_H} x2={INNER_W} y2={INNER_H} stroke="var(--rule)" />
        <line x1={0} y1={0} x2={0} y2={INNER_H} stroke="var(--rule)" />

        {points.map((pt, i) => {
          const isNoise = result.assignments[i] === -1
          return (
            <circle
              key={i}
              cx={xScale(pt[0])}
              cy={yScale(pt[1])}
              r={result.pointTypes[i] === 'core' ? 4.5 : 3.5}
              fill={isNoise ? '#aaa' : classColor(result.assignments[i])}
              fillOpacity={isNoise ? 0.5 : result.pointTypes[i] === 'border' ? 0.6 : 0.85}
              stroke="white"
              strokeWidth={0.6}
            />
          )
        })}
      </g>
      <text x={W / 2} y={H - 2} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)" fill="var(--ink-soft)">
        DBSCAN (ε=0.35) follows shape correctly
      </text>
    </svg>
  )
}

export default function ClusterCompare() {
  const points = useMemo<[number, number][]>(
    () => twoMoons(120, 0.08, 7).map(p => [p.x, p.y]),
    []
  )

  return (
    <BeforeAfterCompare
      before={<KMeansPanel points={points} />}
      afterContent={<DBSCANPanel points={points} />}
      beforeLabel="K-Means"
      afterLabel="DBSCAN"
      height={H + 8}
    />
  )
}
