import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

type Variant = 'primary' | 'secondary'

const classes: Record<Variant, string> = {
  primary:
    'lift inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-accent px-5 py-3 text-sm font-semibold text-on-accent no-underline hover:bg-accent-hover active:translate-y-px',
  secondary:
    'lift inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-line-strong px-5 py-3 text-sm font-semibold text-ink no-underline hover:bg-surface hover:border-ink active:translate-y-px',
}

interface ButtonLinkProps {
  href: string
  children: ReactNode
  variant?: Variant
  className?: string
  external?: boolean
  download?: boolean
}

export function ButtonLink({
  href,
  children,
  variant = 'primary',
  className = '',
  external = false,
  download = false,
}: ButtonLinkProps) {
  const isExternal = external || /^https?:|^mailto:|^tel:/.test(href)
  const styles = `${classes[variant]} ${className}`

  if (isExternal || download) {
    return (
      <a
        href={href}
        className={styles}
        {...(download ? { download: '' } : {})}
        {...(isExternal ? { rel: 'noopener noreferrer', target: '_blank' } : {})}
      >
        {children}
      </a>
    )
  }

  return (
    <Link to={href} className={styles}>
      {children}
    </Link>
  )
}
