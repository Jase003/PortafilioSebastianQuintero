import type { ReactNode } from 'react'

type HeadingLevel = 'h1' | 'h2'

export function SectionHeader({
  id,
  eyebrow,
  title,
  description,
  action,
  level = 'h2',
  className = '',
  titleClassName = '',
  descriptionClassName = '',
}: {
  id?: string
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
  level?: HeadingLevel
  className?: string
  titleClassName?: string
  descriptionClassName?: string
}) {
  const Heading = level
  return (
    <div className={`flex flex-wrap items-end justify-between gap-4 ${className}`.trim()}>
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">{eyebrow}</p>
        ) : null}
        <Heading id={id} className={titleClassName}>
          {title}
        </Heading>
        {description ? <p className={descriptionClassName}>{description}</p> : null}
      </div>
      {action}
    </div>
  )
}
