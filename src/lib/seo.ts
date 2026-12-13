const fallbackUrl = 'https://example.com'

export const siteUrl = (import.meta.env.VITE_SITE_URL ?? fallbackUrl).replace(/\/+$/, '')

export const defaultOgImage = `${siteUrl}/og/default.png`

export function canonicalUrl(path: string): string {
  return `${siteUrl}${path}`
}

export const defaultOgLocale = 'es_CO'
