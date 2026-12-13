import type { ReactNode } from 'react'

type PillVariant = 'tech' | 'accent'

const variants: Record<PillVariant, string> = {
  tech: 'border border-line bg-canvas px-2.5 py-1 font-mono text-xs text-ink-muted',
  accent: 'border border-accent-text px-2 py-0.5 font-mono text-xs text-accent-text',
}

export function Pill({
  children,
  variant = 'tech',
  className = '',
}: {
  children: ReactNode
  variant?: PillVariant
  className?: string
}) {
  return (
    <span
      className={`inline-flex max-w-full items-center rounded-full ${variants[variant]} ${className}`.trim()}
    >
      {children}
    </span>
  )
}
