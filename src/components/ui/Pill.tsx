import type { ReactNode } from 'react'

type PillVariant = 'tech' | 'accent'

const base =
  'inline-flex items-center rounded-full border border-line bg-canvas font-mono text-xs text-ink-muted'
const variants: Record<PillVariant, string> = {
  tech: 'px-2.5 py-1',
  accent: 'border-accent-text px-2 py-0.5 text-accent-text',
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
  return <span className={`${base} ${variants[variant]} ${className}`.trim()}>{children}</span>
}
