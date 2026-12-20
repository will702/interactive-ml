'use client';

import React from 'react';
import { SliderPanel } from './SliderPanel';
import { ProjectionCanvas } from './ProjectionCanvas';
import { useCvStore } from '@/lib/cv/cvStore';
import MathExpr from '@/components/ml/primitives/Math';

export function IntrinsicDemo() {
  const intrinsic = useCvStore(state => state.intrinsic);
  const setIntrinsic = useCvStore(state => state.setIntrinsic);
  const { fx, fy, cx, cy, skew } = intrinsic ?? { fx: 400, fy: 400, cx: 320, cy: 240, skew: 0 };

  // Fixed extrinsic for the intrinsic demo
  const rx = 0.5, ry = 0.5, rz = 0;
  const tx = 0, ty = 0, tz = 3;

  const kMatrixLatex = `K = \\begin{bmatrix} \\color{#C2410C}{${fx.toFixed(1)}} & ${skew.toFixed(1)} & ${cx.toFixed(1)} \\\\ 0 & \\color{#C2410C}{${fy.toFixed(1)}} & ${cy.toFixed(1)} \\\\ 0 & 0 & 1 \\end{bmatrix}`;

  return (
    <div className="space-y-4">
      {/* Simulation — full width, hero focus */}
      <div className="relative flex min-h-[520px] justify-center overflow-hidden rounded-lg border border-rule bg-paper-warm p-6 sm:p-10 lg:min-h-[620px]">
        <ProjectionCanvas
          fx={fx} fy={fy} cx={cx} cy={cy} skew={skew}
          rx={rx} ry={ry} rz={rz} tx={tx} ty={ty} tz={tz}
        />
      </div>

      {/* Controls — compact strip below */}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-rule bg-surface p-4">
          <h4 className="mb-3 font-sans text-[13px] font-medium text-ink-soft">Matrix K</h4>
          <div className="flex justify-center overflow-x-auto rounded-md border border-rule bg-surface-2 p-1.5 [&_.katex]:text-[0.5rem] [&_.katex-display]:my-0">
            <MathExpr tex={kMatrixLatex} block />
          </div>
        </div>

        <SliderPanel
          title="Projection Control"
          compact
          sliders={[
            { label: 'Focal X (fx)', min: 100, max: 1000, step: 10, value: fx, onChange: (v) => setIntrinsic({ fx: v }) },
            { label: 'Focal Y (fy)', min: 100, max: 1000, step: 10, value: fy, onChange: (v) => setIntrinsic({ fy: v }) },
            { label: 'Center X (cx)', min: 0, max: 640, step: 10, value: cx, onChange: (v) => setIntrinsic({ cx: v }) },
            { label: 'Center Y (cy)', min: 0, max: 480, step: 10, value: cy, onChange: (v) => setIntrinsic({ cy: v }) },
            { label: 'Skew', min: -5, max: 5, step: 0.1, value: skew, onChange: (v) => setIntrinsic({ skew: v }) },
          ]}
        />

        <div className="rounded-lg border border-rule bg-surface-2 p-4">
          <p className="mb-2 font-sans text-[13px] font-medium text-ink">Geometric note</p>
          <p className="font-sans text-[13px] leading-relaxed text-ink-soft">
            The intrinsic matrix defines the mapping between camera-centric rays and the discretized pixel grid.
          </p>
        </div>
      </div>

      <p className="caption pt-2 text-center">
        Varying intrinsic scale and perspective.
      </p>
    </div>
  );
}
