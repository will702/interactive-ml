'use client'
import { ReactNode } from 'react'

interface FigureProps {
  caption: string
  children: ReactNode
  /** Wrap the content in a bordered surface panel. */
  framed?: boolean
  /** Caption alignment. Defaults to left. */
  align?: 'left' | 'center'
}

export default function Figure({ caption, children, framed = false, align = 'left' }: FigureProps) {
  return (
    <figure className="my-8">
      {framed ? (
        <div className="rounded-lg border border-rule bg-surface p-6 md:p-8">{children}</div>
      ) : (
        children
      )}
      <figcaption
        className={`caption mt-3 ${align === 'center' ? 'text-center' : ''}`}
      >
        {caption}
      </figcaption>
    </figure>
  )
}
