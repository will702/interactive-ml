'use client'
import { ReactNode, useState } from 'react'

interface PlaygroundProps {
  children: (reset: number) => ReactNode
  label?: string
}

export default function Playground({ children, label = 'Playground' }: PlaygroundProps) {
  const [resetKey, setResetKey] = useState(0)

  return (
    <div className="my-8 overflow-hidden rounded-md border border-rule">
      <div className="flex items-center justify-between border-b border-rule px-4 py-2.5 font-serif text-[length:var(--step--1)] text-ink-soft">
        <span>{label}</span>
        <button
          onClick={() => setResetKey(k => k + 1)}
          className="min-h-11 rounded-sm border border-rule bg-transparent px-2.5 py-1 text-[length:var(--step--1)] text-ink-soft transition-colors hover:border-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          Reset
        </button>
      </div>
      <div className="p-6">
        {children(resetKey)}
      </div>
    </div>
  )
}
