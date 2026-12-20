'use client';

import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import { SimulationScene } from './SimulationScene';

export function TriangulationLab() {
  const [mode, setMode] = useState<'synthetic' | 'real'>('synthetic');
  const [timescale, setTimescale] = useState(1.0);

  return (
    <div className="group relative flex h-[600px] w-full flex-col overflow-hidden rounded-lg border border-rule bg-paper">
      <div className="flex items-center justify-between border-b border-rule bg-paper-warm p-4">
        <div className="flex gap-2">
          <button
            onClick={() => setMode('synthetic')}
            className={`min-h-[44px] rounded-md px-4 py-1.5 font-sans text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${mode === 'synthetic' ? 'bg-accent text-accent-ink' : 'text-ink-soft hover:bg-surface-2 hover:text-ink'}`}
          >
            Synthetic
          </button>
          <button
            onClick={() => setMode('real')}
            className={`min-h-[44px] rounded-md px-4 py-1.5 font-sans text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${mode === 'real' ? 'bg-accent text-accent-ink' : 'text-ink-soft hover:bg-surface-2 hover:text-ink'}`}
          >
            Empirical
          </button>
        </div>
        <div className="flex items-center gap-4">
          <label className="font-sans text-[13px] font-medium text-ink-soft">Time scale {timescale.toFixed(1)}×</label>
          <input
            type="range" min="0" max="2" step="0.1" value={timescale}
            onChange={(e) => setTimescale(parseFloat(e.target.value))}
            className="w-32 h-px bg-rule appearance-none cursor-pointer accent-ink"
          />
        </div>
      </div>

      <div className="flex-1 relative">
        <Canvas camera={{ position: [5, 5, 5], fov: 50 }} gl={{ alpha: true }}>
          <ambientLight intensity={1} />
          <pointLight position={[10, 10, 10]} intensity={1} />
          <Grid infiniteGrid fadeDistance={20} cellColor="#e2e8f0" sectionColor="#cbd5e1" />

          <SimulationScene mode={mode} timescale={timescale} />

          <OrbitControls makeDefault />
        </Canvas>
        <div className="caption pointer-events-none absolute bottom-5 left-5">
          Ray-intersection simulation
        </div>
      </div>
    </div>
  );
}
