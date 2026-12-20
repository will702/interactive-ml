'use client';

import React, { useState, useEffect } from 'react';
import { SliderPanel } from './SliderPanel';
import { ProjectionCanvas } from './ProjectionCanvas';
import { ThreeScene } from './ThreeScene';
import { useCvStore } from '@/lib/cv/cvStore';
import { Rotate3d, Play, Pause } from 'lucide-react';
import MathExpr from '@/components/ml/primitives/Math';

export function ExtrinsicDemo() {
  const extrinsic = useCvStore(state => state.extrinsic);
  const setExtrinsic = useCvStore(state => state.setExtrinsic);
  const { rx, ry, rz, tx, ty, tz } = extrinsic;
  const [autoOrbit, setAutoOrbit] = useState(false);

  // Fixed intrinsic for extrinsic demo
  const fx = 400, fy = 400, cx = 320, cy = 240;

  useEffect(() => {
    let frameId: number;
    if (autoOrbit) {
      const update = () => {
        setExtrinsic(prev => ({ ry: (prev.ry + 0.02) % (Math.PI * 2) }));
        frameId = requestAnimationFrame(update);
      };
      frameId = requestAnimationFrame(update);
    }
    return () => cancelAnimationFrame(frameId);
  }, [autoOrbit, setExtrinsic]);

  const extrinsicLatex = `t = \\begin{bmatrix} \\color{#C2410C}{${tx.toFixed(1)}} \\\\ \\color{#C2410C}{${ty.toFixed(1)}} \\\\ \\color{#C2410C}{${tz.toFixed(1)}} \\end{bmatrix}`;

  return (
    <div className="space-y-4">
      {/* Dual simulation — full width, hero focus */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="group relative aspect-[4/3] min-h-[360px] w-full overflow-hidden rounded-lg border border-rule bg-paper-warm md:aspect-[16/10]">
           <ThreeScene rx={rx} ry={ry} rz={rz} tx={tx} ty={ty} tz={tz} />
           <div className="pointer-events-none absolute left-4 top-4 z-10 font-sans text-[13px] font-medium text-ink-soft">
             World space
           </div>
        </div>
        <div className="group relative flex aspect-[4/3] min-h-[360px] w-full items-center justify-center overflow-hidden rounded-lg border border-rule bg-paper-warm p-4 sm:p-6 md:aspect-[16/10]">
          <ProjectionCanvas
            fx={fx} fy={fy} cx={cx} cy={cy}
            rx={rx} ry={ry} rz={rz} tx={tx} ty={ty} tz={tz}
          />
          <div className="pointer-events-none absolute left-4 top-4 z-10 font-sans text-[13px] font-medium text-ink-soft">
             Image plane
           </div>
        </div>
      </div>

      {/* Controls — compact strip below */}
      <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-rule bg-surface p-4">
          <h4 className="mb-3 font-sans text-[13px] font-medium text-ink-soft">Translation vector</h4>
          <div className="flex justify-center rounded-md border border-rule bg-surface-2 p-1.5 [&_.katex]:text-[0.5rem] [&_.katex-display]:my-0">
            <MathExpr tex={extrinsicLatex} block />
          </div>
          <button
            onClick={() => setAutoOrbit(!autoOrbit)}
            aria-label={autoOrbit ? 'Pause auto-orbit' : 'Start auto-orbit'}
            className={`mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md px-3 py-2.5 text-center font-sans text-sm font-medium leading-tight transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent
              ${autoOrbit
                ? 'border border-rule bg-surface-2 text-ink'
                : 'bg-accent text-accent-ink hover:opacity-90'}`}
          >
            {autoOrbit ? <Pause size={12} /> : <Play size={12} />}
            {autoOrbit ? 'Pause' : 'Auto-orbit'}
            <Rotate3d size={12} className={autoOrbit ? 'animate-spin' : ''} />
          </button>
        </div>

        <SliderPanel
          title="Rotation [R]"
          compact
          sliders={[
            { label: 'Pitch (Rx)', min: -Math.PI, max: Math.PI, step: 0.1, value: rx, onChange: (v) => setExtrinsic({ rx: v }) },
            { label: 'Yaw (Ry)', min: -Math.PI, max: Math.PI, step: 0.1, value: ry, onChange: (v) => setExtrinsic({ ry: v }) },
            { label: 'Roll (Rz)', min: -Math.PI, max: Math.PI, step: 0.1, value: rz, onChange: (v) => setExtrinsic({ rz: v }) },
          ]}
        />
        <SliderPanel
          title="Translation [t]"
          compact
          sliders={[
            { label: 'X Position', min: -5, max: 5, step: 0.1, value: tx, onChange: (v) => setExtrinsic({ tx: v }) },
            { label: 'Y Position', min: -5, max: 5, step: 0.1, value: ty, onChange: (v) => setExtrinsic({ ty: v }) },
            { label: 'Z Position', min: 1, max: 10, step: 0.1, value: tz, onChange: (v) => setExtrinsic({ tz: v }) },
          ]}
        />
      </div>

      <p className="caption pt-2 text-center">
        Rigid-body transformation and its image projection.
      </p>
    </div>
  );
}
