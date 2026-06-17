'use client'
import { useMemo, useState } from 'react'
import { irisData } from '@/lib/data/real'
import { gaussianBlobs } from '@/lib/data/synthetic'
import { runPCA } from '@/lib/algorithms/pca'
import { runLDA } from '@/lib/algorithms/lda'
import { runTSNE } from '@/lib/algorithms/tsne'
import { classColor } from '@/lib/scales'
import type { Point } from '@/lib/data/synthetic'
import SandboxPanel from '@/components/playground/SandboxPanel'
import Slider from '@/components/playground/Slider'
import Select from '@/components/playground/Select'

const W = 300
const H = 260
const MARGIN = 14

type Method = 'pca' | 'lda' | 'tsne'
type Dataset = 'iris' | 'blobs'

function getProjections(
  method: Method,
  pts: [number, number][],
  labels: number[],
  perplexity: number,
): [number, number][] {
  if (method === 'pca') {
    return runPCA(pts).projections
  }
  if (method === 'lda') {
    return runLDA(pts, labels).projections
  }
  // t-SNE — use final state
  const states = runTSNE(pts, perplexity, 50, 5, 42)
  if (states.length === 0) return []
  return states[states.length - 1].projections
}

function LiveScatter({
  projections,
  data,
  method,
}: {
  projections: [number, number][]
  data: Point[]
  method: Method
}) {
  const { xs, ys } = useMemo(() => {
    if (projections.length === 0) return { xs: [], ys: [] }
    const rawXs = projections.map(p => p[0])
    const rawYs = projections.map(p => p[1])
    const xMin = Math.min(...rawXs), xMax = Math.max(...rawXs)
    const yMin = Math.min(...rawYs), yMax = Math.max(...rawYs)
    const padX = (xMax - xMin) * 0.12 || 0.1
    const padY = (yMax - yMin) * 0.12 || 0.1
    const innerW = W - 2 * MARGIN
    const innerH = H - 2 * MARGIN
    const xs = rawXs.map(x => MARGIN + ((x - xMin + padX) / (xMax - xMin + 2 * padX)) * innerW)
    const ys = rawYs.map(y => MARGIN + innerH - ((y - yMin + padY) / (yMax - yMin + 2 * padY)) * innerH)
    return { xs, ys }
  }, [projections])

  const methodNames: Record<Method, string> = {
    pca: 'PCA',
    lda: 'LDA',
    tsne: 't-SNE',
  }

  const innerW = W - 2 * MARGIN
  const innerH = H - 2 * MARGIN

  return (
    <svg width={W} height={H} role="img" aria-label={`${methodNames[method]} projection`}>
      <rect
        x={MARGIN} y={MARGIN}
        width={innerW} height={innerH}
        fill="none" stroke="var(--rule)" strokeWidth={0.8} rx={2}
      />
      <text
        x={MARGIN + innerW / 2} y={MARGIN - 3}
        textAnchor="middle"
        fontSize={10}
        fontFamily="var(--font-display)"
        fill="var(--ink-soft)"
      >
        {methodNames[method]}
      </text>
      {projections.map((_p, i) => (
        <circle
          key={i}
          cx={xs[i]}
          cy={ys[i]}
          r={3.5}
          fill={classColor(data[i]?.label ?? 0)}
          fillOpacity={0.82}
          stroke="var(--paper)"
          strokeWidth={0.8}
        />
      ))}
    </svg>
  )
}

export default function DimRedLiveSandbox() {
  const [method, setMethod] = useState<Method>('pca')
  const [perplexity, setPerplexity] = useState(15)
  const [datasetKey, setDatasetKey] = useState<Dataset>('iris')

  const data: Point[] = useMemo(
    () => datasetKey === 'iris' ? irisData : gaussianBlobs(3, 50, 1.0, 42),
    [datasetKey]
  )

  const pts = useMemo(() => data.map(p => [p.x, p.y] as [number, number]), [data])
  const labels = useMemo(() => data.map(p => p.label), [data])

  const projections = useMemo(
    () => getProjections(method, pts, labels, perplexity),
    [method, pts, labels, perplexity]
  )

  return (
    <SandboxPanel
      title="Dimensionality Reduction — Live Projection"
      controls={
        <>
          <Select
            label="Method"
            options={[
              { value: 'pca', label: 'PCA' },
              { value: 'lda', label: 'LDA' },
              { value: 'tsne', label: 't-SNE' },
            ]}
            value={method}
            onChange={v => setMethod(v as Method)}
          />
          <Select
            label="Dataset"
            options={[
              { value: 'iris', label: 'Iris' },
              { value: 'blobs', label: 'Gaussian blobs' },
            ]}
            value={datasetKey}
            onChange={v => setDatasetKey(v as Dataset)}
          />
          {method === 'tsne' && (
            <Slider
              label="Perplexity"
              min={5}
              max={30}
              step={5}
              value={perplexity}
              onChange={setPerplexity}
            />
          )}
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 'var(--step--2)',
            color: 'var(--ink-soft)',
            marginTop: '0.5rem',
            lineHeight: 1.6,
          }}>
            <div>{method === 'pca' && 'Linear — max variance'}</div>
            <div>{method === 'lda' && 'Supervised — max separation'}</div>
            <div>{method === 'tsne' && 'Nonlinear — local neighborhoods'}</div>
            <div style={{ marginTop: '0.25rem' }}>
              {data.length} points · {[...new Set(labels)].length} classes
            </div>
          </div>
        </>
      }
      viz={
        <LiveScatter projections={projections} data={data} method={method} />
      }
    />
  )
}
