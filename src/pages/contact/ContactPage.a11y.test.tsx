import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import axe from 'axe-core'
import ContactPage from './ContactPage'

vi.mock('@/components/seo/Seo', () => ({ Seo: () => null }))

describe('ContactPage · accesibilidad estructural', () => {
  it('no tiene violaciones de axe fuera de contraste (jsdom no calcula layout)', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/contacto/?motivo=freelance&servicio=landing-page']}>
        <ContactPage />
      </MemoryRouter>,
    )

    const results = await axe.run(container, {
      rules: {
        'color-contrast': { enabled: false },
      },
    })

    const summary = results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.length,
    }))

    expect(summary).toEqual([])
  })
})
