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
    <div className="flex w-full flex-col items-center rounded-lg border border-rule bg-surface p-6 md:p-8">
      <div className="mb-8 w-full">
        <label className="mb-3 block font-sans text-[13px] font-medium text-ink-soft">Operator preset</label>
        <div className="relative">
          <select
            value={preset}
            onChange={handlePresetChange}
            className="w-full appearance-none rounded-md border border-rule bg-surface p-3 pr-10 font-sans text-sm font-medium text-ink shadow-[var(--shadow-sm)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <option value="Custom">Custom Operator</option>
            {Object.keys(KERNELS).map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint" />
        </div>
      </div>

      <div className="inline-block rounded-md border border-rule bg-surface-2 p-2">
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
                  className="h-14 w-14 rounded-sm border border-rule bg-surface text-center font-mono text-xs font-medium text-ink transition-colors hover:border-rule-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent md:w-16"
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="caption mt-5">Editable linear transformation grid.</p>
    </div>
  );
}
