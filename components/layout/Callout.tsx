import React from 'react';
import { BookMarked, Info, AlertCircle, type LucideIcon } from 'lucide-react';

interface Props {
  title: string;
  children: React.ReactNode;
  type?: 'tip' | 'info' | 'warning';
}

const accentVar: Record<NonNullable<Props['type']>, string> = {
  tip: 'var(--accent)',
  info: 'oklch(0.55 0.13 250)',
  warning: 'oklch(0.55 0.16 25)',
};

const Icons: Record<NonNullable<Props['type']>, LucideIcon> = {
  tip: BookMarked,
  info: Info,
  warning: AlertCircle,
};

export function Callout({ title, children, type = 'tip' }: Props) {
  const Icon = Icons[type];
  const accent = accentVar[type];

  return (
    <div
      className="my-8 rounded-lg border border-rule bg-surface-2 p-5"
      style={{ borderLeft: `3px solid ${accent}` }}
    >
      <div className="mb-2 flex items-center gap-2">
        <Icon size={15} className="shrink-0" style={{ color: accent }} />
        <span className="font-sans text-sm font-semibold text-ink">{title}</span>
      </div>
      <div className="font-sans text-[var(--step-0)] leading-relaxed text-ink-soft">
        {children}
      </div>
    </div>
  );
}
