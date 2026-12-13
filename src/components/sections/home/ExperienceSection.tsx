/* eslint-disable jsx-a11y/no-redundant-roles */
import { Container } from '@/components/ui/Container'

export function ExperienceSection({
  title,
  description,
  items,
}: {
  title: string
  description: string
  items: string[]
}) {
  return (
    <section aria-labelledby="experiencia-titulo">
      <Container className="my-auto py-12 sm:py-16">
        <h2 id="experiencia-titulo" className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">{description}</p>
        <ol className="mt-8 grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-12" role="list">
          {items.map((item, index) => (
            <li
              key={item}
              className={`lift rounded-card border border-line bg-surface p-6 hover:border-line-strong lg:p-8 ${
                index === 0 ? 'lg:col-span-5' : index === 1 ? 'lg:col-span-4' : 'md:col-span-2 lg:col-span-3'
              }`}
            >
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-canvas font-mono text-xs text-accent-text"
              >
                0{index + 1}
              </span>
              <p className="mt-4 text-base leading-relaxed text-ink">{item}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  )
}
