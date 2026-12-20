'use client';

interface SliderProps {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}

export default function Slider({ label, min, max, step, value, onChange }: SliderProps) {
  return (
    <label className="flex flex-col gap-1 font-sans text-[length:var(--step--1)] text-ink-soft">
      <span className="flex justify-between">
        <span>{label}</span>
        <span className="font-mono text-ink">{value}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full accent-accent"
      />
    </label>
  );
}
