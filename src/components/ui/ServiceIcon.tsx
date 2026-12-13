import type { ReactNode } from 'react'

const paths: Record<string, ReactNode> = {
  'landing-page': (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18" />
      <path d="M7 6.5h.01M10 6.5h.01" />
      <path d="M7 13h6M7 16h4" />
    </>
  ),
  'sitio-estatico': (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5" />
      <path d="m3 16 9 5 9-5" />
    </>
  ),
  'rendimiento-accesibilidad': (
    <>
      <path d="M4.5 18a9 9 0 1 1 15 0" />
      <path d="m12 14 4-4" />
      <circle cx="12" cy="14" r="1" />
    </>
  ),
  'correccion-de-bugs': (
    <>
      <rect x="8" y="8" width="8" height="10" rx="4" />
      <path d="M12 8V5M9 5l1.5 3M15 5l-1.5 3M8 12H4M20 12h-4M8 16H5M19 16h-3M12 18v2" />
    </>
  ),
}

const fallback = (
  <>
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <path d="M8 9h8M8 13h5" />
  </>
)

export function ServiceIcon({ id }: { id: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[id] ?? fallback}
    </svg>
  )
}
