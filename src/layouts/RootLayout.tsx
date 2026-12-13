import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { SkipLink } from '@/components/layout/SkipLink'

export default function RootLayout() {
  const location = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const liveRef = useRef<HTMLDivElement>(null)
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    mainRef.current?.focus()
    const heading = mainRef.current?.querySelector('h1')?.textContent?.trim()
    if (liveRef.current) {
      liveRef.current.textContent = `Página cargada: ${heading || document.title}`
    }
  }, [location.pathname])

  return (
    <>
      <SkipLink />
      <Header />
      <div ref={liveRef} role="status" aria-live="polite" className="sr-only" />
      <main id="contenido" ref={mainRef} tabIndex={-1} className="min-h-[60vh]">
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
