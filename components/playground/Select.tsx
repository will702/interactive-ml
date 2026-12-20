'use client';

interface SelectProps {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}

export default function Select({ label, options, value, onChange }: SelectProps) {
  return (
    <label className="flex flex-col gap-1 font-sans text-[length:var(--step--1)] text-ink-soft">
      <span>{label}</span>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="rounded-sm border border-rule bg-paper px-[0.5em] py-[0.3em] font-mono text-[length:var(--step--1)] text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
