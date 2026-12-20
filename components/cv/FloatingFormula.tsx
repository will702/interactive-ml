'use client';

import React from 'react';
import MathExpr from '@/components/ml/primitives/Math';

interface Props {
  latex: string;
  title?: string;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
}

export function FloatingFormula({ latex, title, position = 'top-right' }: Props) {
  const positionClasses = {
    'top-right': 'top-6 right-6',
    'top-left': 'top-6 left-6',
    'bottom-right': 'bottom-6 right-6',
    'bottom-left': 'bottom-6 left-6',
  };

  return (
    <div
      className={`absolute ${positionClasses[position]} glass pointer-events-none z-10 hidden w-[280px] max-w-[calc(100%-3rem)] select-none p-5 md:block`}
      aria-live="polite"
      role="region"
      aria-label={title || "Mathematical formula"}
    >
      {title && (
        <h4 className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-accent">
          {title}
        </h4>
      )}
      <div className="flex min-h-[60px] items-center justify-center overflow-x-auto rounded-md bg-surface-2 p-3 text-lg">
        <MathExpr tex={latex} />
      </div>
    </div>
  );
}
