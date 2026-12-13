import type { ReactNode } from 'react'

type HeadingLevel = 'h1' | 'h2'

const defaults: Record<HeadingLevel, { title: string; description: string }> = {
  h1: {
    title: 'mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl',
    description: 'mt-4 text-base leading-relaxed text-ink-muted',
  },
  h2: {
    title: 'text-2xl font-semibold tracking-tight text-ink sm:text-3xl',
    description: 'mt-2 max-w-xl text-sm leading-relaxed text-ink-muted',
  },
}

export function SectionHeader({
  id,
  eyebrow,
  title,
  description,
  action,
  level = 'h2',
  as = 'div',
  className = '',
  titleClassName,
  descriptionClassName,
}: {
  id?: string
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
  level?: HeadingLevel
  as?: 'div' | 'header'
  className?: string
  titleClassName?: string
  descriptionClassName?: string
}) {
  const Heading = level
  const Tag = as
  const style = defaults[level]
  return (
    <Tag className={`flex flex-wrap items-end justify-between gap-4 ${className}`.trim()}>
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">{eyebrow}</p>
        ) : null}
        <Heading id={id} className={titleClassName ?? style.title}>
          {title}
        </Heading>
        {description ? (
          <p className={descriptionClassName ?? style.description}>{description}</p>
        ) : null}
      </div>
      {action}
    </Tag>
  )
}
