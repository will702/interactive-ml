'use client'
/**
 * SVMSandbox
 * Full-featured SVM playground:
 *  - InteractiveScatter for authoring/dragging data
 *  - Kernel selector + C + gamma + degree sliders
 *  - Live 30×30 grid decision boundary + support vector highlights
 */
import { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import {
  trainLinearSVM, predictSVM,
  trainKernelSVM, predictKernelSVM,
} from '@/lib/algorithms/svm-smo'
import { classColor } from '@/lib/scales'
import { InteractiveScatter, Point } from '@/components/ml/primitives/InteractiveScatter'
import SandboxPanel from '@/components/playground/SandboxPanel'
import Slider from '@/components/playground/Slider'
import Select from '@/components/playground/Select'
import { gaussianBlobs } from '@/lib/data/synthetic'

const PW = 300, PH = 300
const GRID = 28

type KernelType = 'linear' | 'rbf' | 'poly'

// Convert gaussian blob data to normalized 0-1 points
function makeInitialPoints(): Point[] {
  const raw = gaussianBlobs(2, 18, 1.2, 99)
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity
  for (const p of raw) {
    xMin = Math.min(xMin, p.x); xMax = Math.max(xMax, p.x)
    yMin = Math.min(yMin, p.y); yMax = Math.max(yMax, p.y)
  }
  const pad = 0.5
  xMin -= pad; xMax += pad; yMin -= pad; yMax += pad
  return raw.map(p => ({
    x: (p.x - xMin) / (xMax - xMin),
    y: 1 - (p.y - yMin) / (yMax - yMin),
    label: p.label,
  }))
}

// Map normalized 0-1 point to model space [-3, 3]
function toModel(nx: number, ny: number): [number, number] {
  return [nx * 6 - 3, ny * 6 - 3]
}

type LinearModel = ReturnType<typeof trainLinearSVM>
type KernelModel = ReturnType<typeof trainKernelSVM>
type AnyModel = { type: 'linear'; m: LinearModel } | { type: 'kernel'; m: KernelModel }

function fitModel(pts: Point[], kernel: KernelType, C: number, gamma: number, degree: number): AnyModel | null {
  if (pts.length < 4) return null
  const classes = new Set(pts.map(p => p.label))
  if (classes.size < 2) return null

  const xs = pts.map(p => toModel(p.x, p.y))
  const labels = pts.map(p => p.label === 0 ? -1 : 1)

  if (kernel === 'linear') {
    return { type: 'linear', m: trainLinearSVM(xs, labels, C, 500) }
  }
  return { type: 'kernel', m: trainKernelSVM(xs, labels, kernel, gamma, degree, C) }
}

function predict(model: AnyModel, mx: number, my: number): number {
  if (model.type === 'linear') return predictSVM(model.m, [mx, my])
  return predictKernelSVM(model.m, [mx, my])
}



export default function SVMSandbox() {
  const [logC, setLogC] = useState(0) // log10 of C; range -2 to 3 = C from 0.01 to 1000
  const C = Math.pow(10, logC)
  const [kernel, setKernel] = useState<KernelType>('rbf')
  const [gamma, setGamma] = useState(0.5)
  const [degree, setDegree] = useState(3)
  const [activeLabel, setActiveLabel] = useState(0)
  const [points, setPoints] = useState<Point[]>(makeInitialPoints)
  const [fittedModel, setFittedModel] = useState<AnyModel | null>(() => {
    const init = makeInitialPoints()
    return fitModel(init, 'rbf', 1.0, 0.5, 3)
  })

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const refit = useCallback((pts: Point[], k: KernelType, c: number, g: number, d: number) => {
    const m = fitModel(pts, k, c, g, d)
    setFittedModel(m)
  }, [])

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  // Re-fit when params change
  useEffect(() => {
    refit(points, kernel, C, gamma, degree) // eslint-disable-line react-hooks/set-state-in-effect
  }, [kernel, C, gamma, degree]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = useCallback((pts: Point[]) => {
    setPoints(pts)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      refit(pts, kernel, C, gamma, degree)
    }, 200)
  }, [refit, kernel, C, gamma, degree])

  // Decision boundary overlay
  const overlay = useMemo(() => {
    if (!fittedModel) return null

    const step = 1 / GRID
    const cells = []
    for (let j = 0; j < GRID; j++) {
      for (let i = 0; i < GRID; i++) {
        const nx = (i + 0.5) * step
        const ny = (j + 0.5) * step
        const [mx, my] = toModel(nx, ny)
        const pred = predict(fittedModel, mx, my)
        cells.push(
          <rect key={`${i}-${j}`}
            x={i * step * PW} y={j * step * PH}
            width={step * PW + 1} height={step * PH + 1}
            fill={classColor(pred)} opacity={0.13} />
        )
      }
    }

    // Linear boundary line
    let boundaryEl = null
    if (fittedModel.type === 'linear') {
      const { w, b } = fittedModel.m
      const [w0, w1] = w
      const norm = Math.sqrt(w0 * w0 + w1 * w1)
      if (norm > 1e-9) {
        const nx1 = 0, nx2 = 1
        const mx1 = nx1 * 6 - 3, mx2 = nx2 * 6 - 3
        const my1 = -(w0 * mx1 + b) / (w1 || 1e-9)
        const my2 = -(w0 * mx2 + b) / (w1 || 1e-9)
        const ny1 = 1 - (my1 + 3) / 6
        const ny2 = 1 - (my2 + 3) / 6
        boundaryEl = (
          <line
            x1={nx1 * PW} y1={ny1 * PH}
            x2={nx2 * PW} y2={ny2 * PH}
            stroke="var(--ink)" strokeWidth={2} />
        )
      }
    }

    // Support vector rings
    const svs = fittedModel.m.supportVectors
    const svRings = svs.map((sv, i) => {
      const nx = (sv[0] + 3) / 6
      const ny = 1 - (sv[1] + 3) / 6
      return (
        <circle key={`sv-${i}`}
          cx={nx * PW} cy={ny * PH} r={12}
          fill="none" stroke="var(--accent)" strokeWidth={2} opacity={0.7} />
      )
    })

    return <>{cells}{boundaryEl}{svRings}</>
  }, [fittedModel])

  const svCount = fittedModel ? fittedModel.m.supportVectors.length : 0

  const controls = (
    <>
      <Slider label="C (regularization)" min={-2} max={3} step={0.1} value={logC} onChange={setLogC} />
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--2)', color: 'var(--ink-soft)', marginBottom: '0.4rem' }}>
        C = {C.toFixed(2)}
      </div>
      <Select
        label="Kernel"
        options={[
          { value: 'linear', label: 'Linear' },
          { value: 'rbf', label: 'RBF' },
          { value: 'poly', label: 'Polynomial' },
        ]}
        value={kernel}
        onChange={v => setKernel(v as KernelType)}
      />
      {kernel !== 'linear' && (
        <Slider label="Gamma" min={0.01} max={2} step={0.01} value={gamma} onChange={setGamma} />
      )}
      {kernel === 'poly' && (
        <Slider label="Degree" min={2} max={6} step={1} value={degree} onChange={setDegree} />
      )}

      <div style={{ marginTop: '0.25rem' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--2)', color: 'var(--ink-soft)', marginBottom: '0.4rem' }}>
          add points
        </div>
        <div style={{ display: 'flex', gap: '0.25rem' }}>
          <button
            onClick={() => setActiveLabel(0)}
            style={{
              flex: 1,
              padding: '0.25em 0',
              minHeight: '2.75rem',
              border: activeLabel === 0 ? '2px solid var(--accent)' : '1px solid var(--rule)',
              borderRadius: '4px',
              background: activeLabel === 0 ? 'color-mix(in oklch, var(--accent) 15%, transparent)' : 'transparent',
              color: activeLabel === 0 ? 'var(--accent)' : 'var(--ink-soft)',
              fontFamily: 'var(--font-mono)',
              fontSize: 'var(--step--2)',
              cursor: 'pointer',
            }}
          >
            class 0
          </button>
          <button
            onClick={() => setActiveLabel(1)}
            style={{
              flex: 1,
              padding: '0.25em 0',
              minHeight: '2.75rem',
              border: activeLabel === 1 ? '2px solid var(--ink)' : '1px solid var(--rule)',
              borderRadius: '4px',
              background: activeLabel === 1 ? 'color-mix(in oklch, var(--ink) 10%, transparent)' : 'transparent',
              color: activeLabel === 1 ? 'var(--ink)' : 'var(--ink-soft)',
              fontFamily: 'var(--font-mono)',
              fontSize: 'var(--step--2)',
              cursor: 'pointer',
            }}
          >
            class 1
          </button>
        </div>
      </div>

      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--2)', color: 'var(--ink-soft)', marginTop: '0.5rem' }}>
        points: {points.length} &nbsp;|&nbsp; SVs: {svCount}
        {C < 1 && <div style={{ marginTop: '0.25rem' }}>wide margin, more violations allowed</div>}
        {C >= 1 && <div style={{ marginTop: '0.25rem' }}>narrow margin, fewer violations</div>}
      </div>
    </>
  )

  const viz = (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
      <InteractiveScatter
        points={points}
        onChange={handleChange}
        width={PW}
        height={PH}
        mode="click"
        activeLabel={activeLabel}
      >
        {overlay}
      </InteractiveScatter>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--step--2)', color: 'var(--ink-soft)' }}>
        click to add &middot; click point to remove &middot; drag to move
      </div>
    </div>
  )

  return (
    <SandboxPanel
      title="SVM — Parameter Sandbox"
      controls={controls}
      viz={viz}
    />
  )
}
