export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'theme'
const EVENT = 'themechange'

export function getSystemTheme(): Theme {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function getStoredTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

export function getCurrentTheme(): Theme {
  if (typeof document === 'undefined') return 'light'
  const attribute = document.documentElement.getAttribute('data-theme')
  if (attribute === 'light' || attribute === 'dark') return attribute
  return getStoredTheme() ?? getSystemTheme()
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement
  root.classList.add('theme-switching')
  root.setAttribute('data-theme', theme)
  root.style.colorScheme = theme
  try {
    window.localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Sin almacenamiento disponible: el tema se mantiene en la sesión actual.
  }
  window.dispatchEvent(new Event(EVENT))
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => root.classList.remove('theme-switching'))
  })
}

export function subscribeTheme(callback: () => void): () => void {
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const listener = () => callback()
  window.addEventListener(EVENT, listener)
  media.addEventListener('change', listener)
  return () => {
    window.removeEventListener(EVENT, listener)
    media.removeEventListener('change', listener)
  }
}

export function getThemeSnapshot(): Theme {
  const attribute = document.documentElement.getAttribute('data-theme')
  return attribute === 'dark' ? 'dark' : 'light'
}

export function getThemeServerSnapshot(): Theme {
  return 'light'
}
