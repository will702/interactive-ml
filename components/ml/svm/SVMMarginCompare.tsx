'use client'
/**
 * SVMMarginCompare
 * BeforeAfterCompare showing hard-margin (C=1000) vs soft-margin (C=0.1)
 * on the same noisy two-class dataset.
 */
import { useMemo } from 'react'
import { gaussianBlobs } from '@/lib/data/synthetic'
import { trainLinearSVM, predictSVM, marginWidth } from '@/lib/algorithms/svm-smo'
import { classColor } from '@/lib/scales'
import { BeforeAfterCompare } from '@/components/ml/primitives/BeforeAfterCompare'

const W = 260, H = 240
const MARGIN = { top: 12, right: 12, bottom: 12, left: 12 }
const INNER_W = W - MARGIN.left - MARGIN.right
const INNER_H = H - MARGIN.top - MARGIN.bottom
const GRID = 28

// Fixed noisy dataset — class-0 cluster shifted toward class-1 territory with one outlier
function makeData() {
  const blobs = gaussianBlobs(2, 30, 1.2, 13)
  return blobs
}

// x range: approx -2.5 to 2.5 for gaussian blobs with spread 1.2
const X_DOM: [number, number] = [-3.5, 3.5]
const Y_DOM: [number, number] = [-3.5, 3.5]

function scaleX(v: number) {
  return ((v - X_DOM[0]) / (X_DOM[1] - X_DOM[0])) * INNER_W
}
function scaleY(v: number) {
  return INNER_H - ((v - Y_DOM[0]) / (Y_DOM[1] - Y_DOM[0])) * INNER_H
}

interface SVMPanelProps {
  C: number
  label: string
}

function SVMPanel({ C, label }: SVMPanelProps) {
  const data = useMemo(() => makeData(), [])
  const xs = useMemo(() => data.map(p => [p.x, p.y]), [data])
  const labels = useMemo(() => data.map(p => p.label === 0 ? -1 : 1), [data])

  const model = useMemo(() => trainLinearSVM(xs, labels, C, 600), [xs, labels, C])

  const cells = useMemo(() => {
    const stepX = (X_DOM[1] - X_DOM[0]) / GRID
    const stepY = (Y_DOM[1] - Y_DOM[0]) / GRID
    return Array.from({ length: GRID * GRID }, (_, idx) => {
      const i = idx % GRID, j = Math.floor(idx / GRID)
      const cx = X_DOM[0] + (i + 0.5) * stepX
      const cy = Y_DOM[0] + (j + 0.5) * stepY
      const pred = predictSVM(model, [cx, cy])
      const sx = scaleX(cx - stepX / 2)
      const sy = scaleY(cy + stepY / 2)
      const sw = scaleX(cx + stepX / 2) - scaleX(cx - stepX / 2)
      const sh = scaleY(cy - stepY / 2) - scaleY(cy + stepY / 2)
      return { sx, sy, sw, sh, pred }
    })
  }, [model])

  const [w0, w1] = model.w
  const norm = Math.sqrt(w0 * w0 + w1 * w1)

  const boundaryLine = useMemo(() => {
    if (norm < 1e-9) return null
    const x1 = X_DOM[0], x2 = X_DOM[1]
    const y1 = -(w0 * x1 + model.b) / (w1 || 1e-9)
    const y2 = -(w0 * x2 + model.b) / (w1 || 1e-9)
    return {
      x1: scaleX(x1), y1: scaleY(y1),
      x2: scaleX(x2), y2: scaleY(y2),
    }
  }, [w0, w1, model.b, norm])

  const marginLines = useMemo(() => {
    if (norm < 1e-9) return null
    const x1 = X_DOM[0], x2 = X_DOM[1]
    return [1, -1].map(sign => {
      const y1 = -(w0 * x1 + model.b - sign) / (w1 || 1e-9)
      const y2 = -(w0 * x2 + model.b - sign) / (w1 || 1e-9)
      return {
        x1: scaleX(x1), y1: scaleY(y1),
        x2: scaleX(x2), y2: scaleY(y2),
      }
    })
  }, [w0, w1, model.b, norm])

  const mw = marginWidth(model)

  const svSet = useMemo(() =>
    new Set(model.supportVectors.map(sv => `${sv[0].toFixed(3)},${sv[1].toFixed(3)}`)),
    [model]
  )

  return (
    <div style={{ padding: '0.75rem' }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--2)', color: 'var(--ink-soft)', marginBottom: '0.4rem' }}>
        {label} &nbsp;&middot;&nbsp; margin: {isFinite(mw) ? mw.toFixed(2) : '∞'} &nbsp;&middot;&nbsp; SVs: {model.supportVectors.length}
      </div>
      <svg width={W} height={H} role="img" aria-label={`SVM with ${label}`}>
        <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
          {cells.map((c, i) => (
            <rect key={i} x={c.sx} y={c.sy} width={c.sw} height={c.sh}
              fill={classColor(c.pred)} opacity={0.13} />
          ))}

          {marginLines && marginLines.map((ml, i) => (
            <line key={i}
              x1={ml.x1} y1={ml.y1} x2={ml.x2} y2={ml.y2}
              stroke="var(--ink-soft)" strokeWidth={1} strokeDasharray="4 3" />
          ))}

          {boundaryLine && (
            <line
              x1={boundaryLine.x1} y1={boundaryLine.y1}
              x2={boundaryLine.x2} y2={boundaryLine.y2}
              stroke="var(--ink)" strokeWidth={2} />
          )}

          {data.map((pt, i) => {
            const key = `${pt.x.toFixed(3)},${pt.y.toFixed(3)}`
            const isSV = svSet.has(key)
            const isViolation = labels[i] * (w0 * pt.x + w1 * pt.y + model.b) < 1
            return (
              <g key={i}>
                {isSV && (
                  <circle
                    cx={scaleX(pt.x)} cy={scaleY(pt.y)} r={8}
                    fill="none" stroke="var(--accent)" strokeWidth={1.5} />
                )}
                <circle
                  cx={scaleX(pt.x)} cy={scaleY(pt.y)} r={4}
                  fill={isViolation ? 'none' : classColor(pt.label)}
                  stroke={classColor(pt.label)}
                  strokeWidth={isViolation ? 1.5 : 1}
                  fillOpacity={isViolation ? 0 : 0.85}
                />
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}

export default function SVMMarginCompare() {
  return (
    <BeforeAfterCompare
      before={<SVMPanel C={1000} label="C=1000 (hard-margin)" />}
      afterContent={<SVMPanel C={0.1} label="C=0.1 (soft-margin)" />}
      beforeLabel="Hard margin (C=1000)"
      afterLabel="Soft margin (C=0.1)"
      height={320}
    />
  )
}
