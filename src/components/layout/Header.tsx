import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { site } from '@/content/site'
import { ThemeToggle } from './ThemeToggle'

export function Header() {
  const [open, setOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      const firstLink = dialog.querySelector<HTMLElement>('nav a')
      firstLink?.focus()
      document.documentElement.classList.add('scroll-locked')
    }
    if (!open && dialog.open) dialog.close()
    if (!open) document.documentElement.classList.remove('scroll-locked')
    return () => {
      document.documentElement.classList.remove('scroll-locked')
    }
  }, [open])

  useEffect(() => {
    const media = window.matchMedia('(min-width: 64rem)')
    const handleChange = () => {
      if (media.matches) setOpen(false)
    }
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target === dialog) closeMenu()
    }
    dialog.addEventListener('click', handleBackdropClick)
    return () => dialog.removeEventListener('click', handleBackdropClick)
  }, [])

  function closeMenu() {
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <header className="sticky top-0 z-20 px-5 pt-2 sm:px-8">
      <div className="glass-surface mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-2 rounded-full px-2 shadow-elevated sm:px-3 lg:h-16 lg:px-4">
        <div className="flex min-w-0 items-center gap-1">
          <Link
            to="/"
            className="inline-flex min-h-11 min-w-0 items-center text-sm font-semibold tracking-tight text-ink no-underline"
          >
            <span className="truncate">{site.name}</span>
            <span className="ml-2 hidden font-mono text-xs font-normal text-ink-muted sm:inline">
              / desarrollador web
            </span>
          </Link>
        </div>

        <nav aria-label="Navegación principal" className="hidden items-center gap-1 lg:flex">
          {site.nav.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              end={item.href === '/'}
              className={({ isActive }) =>
                `inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm no-underline transition-colors duration-150 ${
                  isActive
                    ? 'border-glassline bg-surface font-semibold text-ink'
                    : 'border-transparent font-medium text-ink-muted hover:bg-surface hover:text-ink'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <a
            href={site.cvPath}
            download={site.cvFileName}
            aria-label="Descargar CV en PDF"
            className="control hidden min-h-11 items-center rounded-control border border-glassline px-3 text-sm font-medium text-ink no-underline hover:bg-surface lg:inline-flex"
          >
            CV
          </a>
          <ThemeToggle />
          <button
            ref={triggerRef}
            type="button"
            className="control inline-flex min-h-11 items-center rounded-control border border-glassline px-3 text-sm font-medium text-ink hover:bg-surface lg:hidden"
            aria-expanded={open}
            aria-controls="menu-movil"
            onClick={() => setOpen(true)}
          >
            Menú
          </button>
        </div>
      </div>

      <dialog
        id="menu-movil"
        ref={dialogRef}
        aria-label="Menú de navegación"
        onClose={() => setOpen(false)}
        className="mobile-menu bg-canvas p-0 text-ink backdrop:bg-scrim lg:hidden"
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="text-sm font-semibold">{site.name}</span>
          <button
            type="button"
            onClick={closeMenu}
            className="control inline-flex min-h-11 items-center rounded-control border border-line-strong px-3 text-sm font-medium text-ink hover:bg-surface"
          >
            Cerrar
          </button>
        </div>
        <nav aria-label="Navegación móvil" className="flex flex-col p-3">
          {site.nav.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              end={item.href === '/'}
              onClick={closeMenu}
              className={({ isActive }) =>
                `inline-flex min-h-12 items-center rounded-control px-3 text-base no-underline ${
                  isActive
                    ? 'bg-surface font-semibold text-ink'
                    : 'text-ink-muted hover:bg-surface hover:text-ink'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line p-3">
          <a
            href={site.cvPath}
            download={site.cvFileName}
            aria-label="Descargar CV en PDF"
            className="control inline-flex min-h-11 w-full items-center justify-center rounded-control border border-line-strong px-3 text-sm font-semibold text-ink no-underline hover:bg-surface"
          >
            Descargar CV en PDF
          </a>
        </div>
      </dialog>
    </header>
  )
}
