'use client';

import React, { useId } from 'react';

export interface SliderProps {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (val: number) => void;
}

interface SliderPanelProps {
  sliders: SliderProps[];
  title?: string;
  compact?: boolean;
}

export function SliderPanel({ sliders, title, compact }: SliderPanelProps) {
  const baseId = useId();

  return (
    <div className={`${compact ? 'p-4 space-y-4' : 'p-6 space-y-7'} rounded-lg border border-rule bg-paper-warm`}>
      {title && (
        <h3 className={`border-b border-rule font-sans font-medium tracking-tight text-ink ${compact ? 'pb-2 text-sm' : 'pb-4 text-base'}`}>
          {title}
        </h3>
      )}
      <div className={`${compact ? 'space-y-4' : 'space-y-7'}`}>
        {sliders.map((slider, idx) => {
          const id = `${baseId}-${idx}`;
          return (
            <div key={slider.label} className={`flex flex-col ${compact ? 'space-y-2' : 'space-y-3'}`}>
              <div className="flex items-center justify-between px-1">
                <label
                  htmlFor={id}
                  className="cursor-pointer font-sans text-[13px] font-medium text-ink-soft"
                >
                  {slider.label}
                </label>
                <span className={`rounded border border-rule bg-surface-2 font-mono font-medium text-ink ${compact ? 'px-2 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'}`}>
                  {slider.value.toFixed(slider.step && slider.step < 1 ? 2 : 1)}
                </span>
              </div>
              <div className={`relative flex items-center px-1 ${compact ? 'h-5' : 'h-6'}`}>
                <input
                  id={id}
                  type="range"
                  min={slider.min}
                  max={slider.max}
                  step={slider.step || 1}
                  value={slider.value}
                  aria-label={slider.label}
                  onChange={(e) => slider.onChange(parseFloat(e.target.value))}
                  className="w-full h-px bg-rule appearance-none cursor-pointer
                            [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
                            [&::-webkit-slider-thumb]:bg-accent [&::-webkit-slider-thumb]:rounded-full
                            [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-paper [&::-webkit-slider-thumb]:shadow-sm
                            [&::-webkit-slider-thumb]:hover:scale-125 [&::-webkit-slider-thumb]:transition-transform
                            [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4
                            [&::-moz-range-thumb]:bg-accent [&::-moz-range-thumb]:rounded-full
                            [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-paper [&::-moz-range-thumb]:shadow-sm
                            [&::-moz-range-thumb]:hover:scale-125 [&::-moz-range-thumb]:transition-transform
                            focus-visible:outline-none"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
