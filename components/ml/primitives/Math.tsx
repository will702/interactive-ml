'use client'
import { useEffect, useRef } from 'react'
import katex from 'katex'

interface MathProps {
  children?: string
  tex?: string
  block?: boolean
}

export default function Math({ children, tex, block = false }: MathProps) {
  const source = tex ?? children ?? ''
  const ref = useRef<HTMLSpanElement | HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return
    katex.render(source, ref.current, {
      displayMode: block,
      throwOnError: false,
    })
  }, [source, block])

  return block
    ? <div ref={ref as React.RefObject<HTMLDivElement>} className="katex-block" />
    : <span ref={ref as React.RefObject<HTMLSpanElement>} />
}
