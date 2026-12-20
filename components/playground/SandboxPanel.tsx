'use client';
import { ReactNode } from 'react';

interface SandboxPanelProps {
  title?: string;
  controls: ReactNode;
  viz: ReactNode;
}

export default function SandboxPanel({ title = 'Try it yourself', controls, viz }: SandboxPanelProps) {
  return (
    <div className="my-8 overflow-hidden rounded-md border border-rule">
      {title && (
        <div className="border-b border-rule px-4 py-2.5 font-serif text-[length:var(--step--1)] text-ink-soft">
          {title}
        </div>
      )}
      <div className="grid min-h-[280px] [grid-template-columns:minmax(180px,240px)_1fr]">
        <div className="flex flex-col gap-4 border-r border-rule p-4">
          {controls}
        </div>
        <div className="flex items-center justify-center p-4">
          {viz}
        </div>
      </div>
    </div>
  );
}
