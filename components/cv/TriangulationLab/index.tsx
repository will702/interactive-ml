'use client';

import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import { SimulationScene } from './SimulationScene';

export function TriangulationLab() {
  const [mode, setMode] = useState<'synthetic' | 'real'>('synthetic');
  const [timescale, setTimescale] = useState(1.0);

  return (
    <div className="flex flex-col h-[600px] w-full bg-paper border border-rule shadow-sm rounded overflow-hidden relative group">
      <div className="flex items-center justify-between p-6 border-b border-rule bg-paper-warm">
        <div className="flex gap-4">
          <button
            onClick={() => setMode('synthetic')}
            className={`px-4 py-1.5 rounded-sm text-xs font-sans font-medium uppercase tracking-wider transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${mode === 'synthetic' ? 'bg-accent text-paper shadow-sm' : 'text-ink-soft hover:text-ink'}`}
          >
            Synthetic
          </button>
          <button
            onClick={() => setMode('real')}
            className={`px-4 py-1.5 rounded-sm text-xs font-sans font-medium uppercase tracking-wider transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${mode === 'real' ? 'bg-accent text-paper shadow-sm' : 'text-ink-soft hover:text-ink'}`}
          >
            Empirical
          </button>
        </div>
        <div className="flex items-center gap-6">
          <label className="text-xs font-sans font-medium text-ink-soft uppercase tracking-wider italic">Temporal Scale: {timescale.toFixed(1)}x</label>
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
        <div className="absolute bottom-6 left-6 text-ink-soft text-xs font-sans font-medium uppercase tracking-wider pointer-events-none italic">
          Fig. 4.B — Ray-Intersection Simulation
        </div>
      </div>
    </div>
  );
}
