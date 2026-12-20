'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Pause, RotateCcw, ChevronRight } from 'lucide-react';
import { KERNELS } from '@/lib/cv/kernels';

const INPUT_SIZE = 6;

const INITIAL_IMAGE = [
  [0, 0, 0, 0, 0, 0],
  [0, 255, 255, 255, 0, 0],
  [0, 255, 0, 255, 0, 0],
  [0, 255, 255, 255, 0, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
];

export function ConvAnimation() {
  const [kernelName, setKernelName] = useState('Sobel X');
  const kernel = useMemo(() => KERNELS[kernelName], [kernelName]);
  const kernelSize = kernel.length;
  const radius = Math.floor(kernelSize / 2);

  const [stepX, setStepX] = useState(0);
  const [stepY, setStepY] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [output, setOutput] = useState<number[][]>(Array(INPUT_SIZE).fill(0).map(() => Array(INPUT_SIZE).fill(0)));

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const calculateStep = React.useCallback(() => {
    let sum = 0;
    for (let ky = 0; ky < kernelSize; ky++) {
      for (let kx = 0; kx < kernelSize; kx++) {
        const iy = stepY + ky - radius;
        const ix = stepX + kx - radius;

        const val = (iy >= 0 && iy < INPUT_SIZE && ix >= 0 && ix < INPUT_SIZE)
            ? INITIAL_IMAGE[iy][ix]
            : 0;
        sum += val * kernel[ky][kx];
      }
    }

    const kernelSum = kernel.flat().reduce((a, b) => a + b, 0);
    const delta = Math.abs(kernelSum) < 0.01 ? 128 : 0;

    setOutput(prev => {
      const next = prev.map(row => [...row]);
      next[stepY][stepX] = Math.min(255, Math.max(0, sum + delta));
      return next;
    });
  }, [stepX, stepY, kernel, kernelSize, radius]);

  const nextStep = React.useCallback(() => {
    calculateStep();
    setStepX(prev => {
      if (prev + 1 >= INPUT_SIZE) {
        setStepY(py => {
          if (py + 1 >= INPUT_SIZE) {
            setIsPlaying(false);
            return 0;
          }
          return py + 1;
        });
        return 0;
      }
      return prev + 1;
    });
  }, [calculateStep]);

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        nextStep();
      }, 400);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, nextStep]);

  const reset = () => {
    setIsPlaying(false);
    setStepX(0);
    setStepY(0);
    setOutput(Array(INPUT_SIZE).fill(0).map(() => Array(INPUT_SIZE).fill(0)));
  };

  const handleKernelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setKernelName(e.target.value);
    reset();
  };

  const getCellColor = (val: number) => `rgb(${val}, ${val}, ${val})`;
  const getCellTextColor = (val: number) => val > 128 ? 'text-ink' : 'text-paper';

  return (
    <div className="flex w-full flex-col items-center gap-8">
      <div className="flex w-full flex-col items-center justify-between gap-4 md:flex-row">
        <div className="flex items-center gap-3 rounded-md border border-rule bg-surface-2 p-2">
           <span className="pl-2 font-sans text-[13px] font-medium text-ink-soft">Selected kernel</span>
           <select
             value={kernelName}
             onChange={handleKernelChange}
             className="rounded-md border border-rule bg-surface px-3 py-2 text-sm font-medium text-ink shadow-[var(--shadow-sm)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
           >
             {Object.keys(KERNELS).map(name => (
               <option key={name} value={name}>{name}</option>
             ))}
           </select>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-rule bg-paper-warm p-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={`flex min-h-[44px] items-center gap-2 rounded-md px-5 py-2.5 text-sm font-medium transition-opacity duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent
              ${isPlaying
                ? 'bg-surface-2 text-ink hover:opacity-80'
                : 'bg-accent text-accent-ink hover:opacity-90'}`}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            onClick={nextStep}
            disabled={isPlaying}
            className="flex min-h-[44px] items-center gap-2 rounded-md border border-rule bg-surface px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-2 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ChevronRight size={14} />
            Step
          </button>
          <div className="mx-1 h-7 w-px bg-rule" />
          <button
            onClick={reset}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-accent-soft hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            title="Reset Animation"
          >
            <RotateCcw size={16} />
          </button>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
       <div className="mx-auto flex w-max flex-col items-center justify-center gap-10 px-1 py-2 lg:flex-row lg:items-start lg:gap-12">
        {/* Input Matrix */}
        <div className="flex flex-col items-center">
          <h3 className="mb-4 font-sans text-[13px] font-medium text-ink-soft">Input image</h3>
          <div className="grid grid-cols-6 gap-px overflow-hidden rounded-md border border-rule bg-rule p-1.5">
            {INITIAL_IMAGE.map((row, y) =>
              row.map((val, x) => {
                const isUnderKernel =
                  y >= stepY - radius && y <= stepY + radius &&
                  x >= stepX - radius && x <= stepX + radius;

                return (
                  <div
                    key={`${y}-${x}`}
                    className="w-12 h-12 flex items-center justify-center text-[11px] font-mono transition-all duration-300"
                    style={{
                      backgroundColor: getCellColor(val),
                      ...(isUnderKernel ? { outline: '2px solid var(--accent)', outlineOffset: '-2px' } : {}),
                    }}
                  >
                    <span className={`${getCellTextColor(val)} ${isUnderKernel ? 'font-bold scale-125' : 'opacity-60'}`}>{val}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Kernel */}
        <div className="flex flex-col items-center justify-center lg:h-[320px]">
          <h3 className="mb-4 font-sans text-[13px] font-medium text-ink-soft">Kernel</h3>
          <div
            className="grid gap-1 rounded-md border border-rule bg-surface-2 p-3 shadow-[var(--shadow-sm)]"
            style={{ gridTemplateColumns: `repeat(${kernelSize}, minmax(0, 1fr))` }}
          >
            {kernel.map((row, y) =>
              row.map((val, x) => (
                <div key={`${y}-${x}`} className="flex h-10 w-10 items-center justify-center rounded-sm border border-rule bg-surface font-mono text-xs font-medium text-ink">
                  {val % 1 === 0 ? val : val.toFixed(2)}
                </div>
              ))
            )}
          </div>
          <div className="mt-6 text-ink-faint">
            <ChevronRight size={28} strokeWidth={1.5} className="rotate-90 lg:rotate-0" />
          </div>
        </div>

        {/* Output Matrix */}
        <div className="flex flex-col items-center">
          <h3 className="mb-4 font-sans text-[13px] font-medium text-ink-soft">Feature map</h3>
          <div className="grid grid-cols-6 gap-px overflow-hidden rounded-md border border-rule bg-rule p-1.5">
            {output.map((row, y) =>
              row.map((val, x) => {
                const isActive = y === stepY && x === stepX;
                const isComputed = y < stepY || (y === stepY && x < stepX);

                return (
                  <div
                    key={`${y}-${x}`}
                    className={`w-12 h-12 flex items-center justify-center text-[11px] font-mono transition-all duration-300`}
                    style={{
                      backgroundColor: isComputed || isActive ? getCellColor(val) : 'transparent',
                      ...(isActive ? { outline: '2px solid var(--accent)', outlineOffset: '-2px' } : {}),
                    }}
                  >
                    <span className={isComputed || isActive ? getCellTextColor(val) : 'text-ink-soft opacity-40'}>
                      {isComputed || isActive ? Math.round(val) : '·'}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
       </div>
      </div>

      <div className="flex w-full flex-col items-center justify-between gap-4 rounded-md border border-rule bg-surface-2 p-5 md:flex-row">
         <div className="flex items-center gap-3">
            <div className={`h-2.5 w-2.5 rounded-full ${isPlaying ? 'bg-accent animate-pulse' : 'bg-rule-strong'}`} />
            <span className="font-sans text-[13px] font-medium text-ink-soft">
               {isPlaying ? 'Sliding window' : 'Paused'}
            </span>
         </div>
         <div className="font-mono text-[13px] text-ink-soft">
            Scanning pixel ({stepX}, {stepY})
         </div>
      </div>
    </div>
  );
}
