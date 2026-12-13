import { useSyncExternalStore } from 'react'
import { applyTheme, getThemeServerSnapshot, getThemeSnapshot, subscribeTheme } from '@/lib/theme'

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot)
  const target = theme === 'dark' ? 'claro' : 'oscuro'

  return (
    <button
      type="button"
      onClick={() => applyTheme(theme === 'dark' ? 'light' : 'dark')}
      aria-label={`Cambiar a tema ${target}`}
      aria-pressed={theme === 'dark'}
      className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-line-strong text-ink transition-colors hover:border-ink"
    >
      <span aria-hidden="true" className="text-base leading-none">
        {theme === 'dark' ? '☀' : '☾'}
      </span>
    </button>
  )
}
