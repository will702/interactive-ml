'use client'
import { useMemo } from 'react'
import { BeforeAfterCompare } from '@/components/ml/primitives/BeforeAfterCompare'
import { gaussianBlobs } from '@/lib/data/synthetic'
import { runPCA } from '@/lib/algorithms/pca'
import { runLDA } from '@/lib/algorithms/lda'
import { classColor } from '@/lib/scales'

// 3-class data where classes overlap in PCA but separate in LDA
const DATA = gaussianBlobs(3, 40, 1.5, 77)
const PTS = DATA.map(p => [p.x, p.y] as [number, number])
const LABELS = DATA.map(p => p.label)

const W = 260
const H = 240
const MARGIN = 18

function normalizeProj(projections: [number, number][]): { xs: number[]; ys: number[] } {
  const rawXs = projections.map(p => p[0])
  const rawYs = projections.map(p => p[1])
  const xMin = Math.min(...rawXs), xMax = Math.max(...rawXs)
  const yMin = Math.min(...rawYs), yMax = Math.max(...rawYs)
  const padX = (xMax - xMin) * 0.12 || 0.1
  const padY = (yMax - yMin) * 0.12 || 0.1
  const xs = rawXs.map(x => MARGIN + ((x - xMin + padX) / (xMax - xMin + 2 * padX)) * (W - 2 * MARGIN))
  const ys = rawYs.map(y => MARGIN + (H - 2 * MARGIN) - ((y - yMin + padY) / (yMax - yMin + 2 * padY)) * (H - 2 * MARGIN))
  return { xs, ys }
}

interface PanelScatterProps {
  projections: [number, number][]
  labels: number[]
  methodLabel: string
  subLabel: string
}

function PanelScatter({ projections, labels, methodLabel, subLabel }: PanelScatterProps) {
  const { xs, ys } = useMemo(() => normalizeProj(projections), [projections])

  return (
    <svg
      width={W}
      height={H}
      role="img"
      aria-label={`${methodLabel} 2D projection`}
      style={{ display: 'block' }}
    >
      {/* Border */}
      <rect
        x={MARGIN} y={MARGIN}
        width={W - 2 * MARGIN} height={H - 2 * MARGIN}
        fill="none" stroke="var(--rule)" strokeWidth={0.8} rx={2}
      />

      {/* Method label */}
      <text
        x={W / 2} y={MARGIN - 4}
        textAnchor="middle"
        fontSize={11}
        fontFamily="var(--font-display)"
        fill="var(--ink)"
        fontWeight={600}
      >
        {methodLabel}
      </text>

      {/* Points */}
      {projections.map((_p, i) => (
        <circle
          key={i}
          cx={xs[i]}
          cy={ys[i]}
          r={3.8}
          fill={classColor(labels[i])}
          fillOpacity={0.82}
          stroke="var(--paper)"
          strokeWidth={0.8}
        />
      ))}

      {/* Sub-label */}
      <text
        x={W / 2} y={H - 3}
        textAnchor="middle"
        fontSize={9}
        fontFamily="var(--font-display)"
        fill="var(--ink-soft)"
      >
        {subLabel}
      </text>
    </svg>
  )
}

export default function DimRedCompare() {
  const pca = useMemo(() => runPCA(PTS), [])
  const lda = useMemo(() => runLDA(PTS, LABELS), [])

  return (
    <div style={{ width: '100%' }}>
      <BeforeAfterCompare
        before={
          <PanelScatter
            projections={pca.projections}
            labels={LABELS}
            methodLabel="PCA"
            subLabel="max variance — classes may overlap"
          />
        }
        afterContent={
          <PanelScatter
            projections={lda.projections}
            labels={LABELS}
            methodLabel="LDA"
            subLabel="max separation — classes pulled apart"
          />
        }
        beforeLabel="PCA — unsupervised"
        afterLabel="LDA — supervised"
        height={H + 8}
      />
      <div style={{
        marginTop: '0.6rem',
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--step--2)',
        color: 'var(--ink-soft)',
        maxWidth: 'var(--measure)',
      }}>
        Same 3-class data, same 2D output. PCA picks the direction of most variance (ignores labels).
        LDA picks the direction that maximises class separation (uses labels).
        Drag the divider to compare.
      </div>
    </div>
  )
}
