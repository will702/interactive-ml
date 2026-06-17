'use client';

import React, { useState } from 'react';
import { KERNELS, KernelMatrix } from '@/lib/cv/kernels';
import { ChevronDown } from 'lucide-react';

interface KernelEditorProps {
  kernel: KernelMatrix;
  onChange: (kernel: KernelMatrix) => void;
}

export function KernelEditor({ kernel, onChange }: KernelEditorProps) {
  const [preset, setPreset] = useState<string>('Custom');

  const handlePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const name = e.target.value;
    setPreset(name);
    if (KERNELS[name]) {
      onChange(KERNELS[name]);
    }
  };

  const handleCellChange = (rowIndex: number, colIndex: number, value: string) => {
    const parsed = parseFloat(value);
    const val = isNaN(parsed) ? 0 : parsed;

    const newKernel = kernel.map((row, r) =>
      row.map((cell, c) => (r === rowIndex && c === colIndex ? val : cell))
    );

    setPreset('Custom');
    onChange(newKernel);
  };

  return (
    <div className="bg-paper-warm border border-rule p-8 rounded-sm flex flex-col items-center shadow-sm w-full relative overflow-hidden">
      <div className="mb-8 w-full">
        <label className="block text-[9px] font-sans font-medium uppercase tracking-[0.2em] text-ink-soft mb-3">Operator Preset</label>
        <div className="relative">
          <select
            value={preset}
            onChange={handlePresetChange}
            className="w-full p-3 pr-10 border border-rule rounded-sm bg-paper text-ink font-sans font-medium text-[10px] uppercase tracking-[0.2em] appearance-none focus:outline-none transition-all shadow-sm"
          >
            <option value="Custom">Custom Operator</option>
            {Object.keys(KERNELS).map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-ink-soft" />
        </div>
      </div>

      <div className="inline-block bg-paper p-2 rounded-sm shadow-sm border border-rule">
        <div className="flex flex-col gap-2">
          {kernel.map((row, r) => (
            <div key={r} className="flex gap-2">
              {row.map((cell, c) => (
                <input
                  key={`${r}-${c}`}
                  type="number"
                  step="any"
                  value={Number(cell.toFixed(4))}
                  onChange={(e) => handleCellChange(r, c, e.target.value)}
                  className="w-14 h-14 md:w-16 md:h-14 text-center rounded-sm bg-paper-warm text-ink font-mono font-medium text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent transition-all border border-rule hover:border-ink-soft"
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-6 text-[9px] font-sans font-medium text-ink-soft uppercase tracking-wider italic">Linear Transformation Grid</p>
    </div>
  );
}
