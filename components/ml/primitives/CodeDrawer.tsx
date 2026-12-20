'use client'

interface CodeDrawerProps {
  code: string
  label?: string
}

export default function CodeDrawer({ code, label = 'Python (sklearn)' }: CodeDrawerProps) {
  return (
    <details className="my-6 rounded-md border border-rule">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 font-serif text-[length:var(--step--1)] text-ink-soft">
        <span className="transition-transform">&#9654;</span>
        {label}
      </summary>
      <pre className="m-0 overflow-x-auto border-t border-rule bg-rule p-4 font-mono text-[length:var(--step--1)] leading-[1.6]">
        <code>{code}</code>
      </pre>
    </details>
  )
}
