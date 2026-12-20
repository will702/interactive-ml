'use client'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

function getScrollParent(el: HTMLElement | null): HTMLElement | null {
  let node = el?.parentElement ?? null
  while (node) {
    const oy = getComputedStyle(node).overflowY
    if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight) {
      return node
    }
    node = node.parentElement
  }
  return null
}

export default function ProgressBar() {
  const pathname = usePathname()
  const ref = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const key = `progress:${pathname}`
    const saved = parseFloat(localStorage.getItem(key) ?? '0')

    const scroller = getScrollParent(ref.current)
    const target: HTMLElement | Window = scroller ?? window

    const read = () => {
      const top = scroller ? scroller.scrollTop : window.scrollY
      const height = scroller
        ? scroller.scrollHeight - scroller.clientHeight
        : document.documentElement.scrollHeight - window.innerHeight
      const pct = height > 0 ? top / height : 0
      const val = Math.min(1, Math.max(0, isNaN(pct) ? 0 : pct))
      setProgress(val)
      if (val > saved) localStorage.setItem(key, String(val))
    }

    // Defer the initial read so it doesn't run synchronously in the effect body.
    const raf = requestAnimationFrame(() => {
      setProgress(saved)
      read()
    })
    target.addEventListener('scroll', read, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      target.removeEventListener('scroll', read)
    }
  }, [pathname])

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="h-[3px] w-[120px] overflow-hidden rounded-[2px] bg-rule"
    >
      <div
        className="h-full bg-accent transition-[width] duration-100 ease-linear"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  )
}
