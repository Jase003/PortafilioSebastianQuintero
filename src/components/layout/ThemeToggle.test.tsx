import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ThemeToggle } from './ThemeToggle'

describe('ThemeToggle', () => {
  it('alterna el tema y persiste la preferencia', async () => {
    document.documentElement.setAttribute('data-theme', 'light')
    const user = userEvent.setup()

    render(<ThemeToggle />)
    const button = screen.getByRole('button', { name: /cambiar a tema oscuro/i })
    expect(button).toHaveAttribute('aria-pressed', 'false')

    await user.click(button)

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(window.localStorage.getItem('theme')).toBe('dark')
    expect(screen.getByRole('button', { name: /cambiar a tema claro/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})
