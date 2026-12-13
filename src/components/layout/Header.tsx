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
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  function closeMenu() {
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <header className="border-b border-line">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Link to="/" className="min-w-0 text-sm font-semibold tracking-tight text-ink">
          {site.name}
          <span className="ml-2 hidden font-mono text-xs font-normal text-ink-muted sm:inline">
            / desarrollador web
          </span>
        </Link>

        <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
          {site.nav.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              end={item.href === '/'}
              className={({ isActive }) =>
                `rounded-[2px] px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'font-semibold text-ink underline decoration-accent-text decoration-2 underline-offset-8'
                    : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={site.cvPath}
            download={site.cvFileName}
            className="hidden min-h-11 items-center rounded-[2px] border border-line-strong px-3 text-sm font-medium text-ink md:inline-flex"
          >
            CV
          </a>
          <ThemeToggle />
          <button
            ref={triggerRef}
            type="button"
            className="inline-flex min-h-11 items-center rounded-[2px] border border-line-strong px-3 text-sm font-medium text-ink md:hidden"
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
        className="m-0 h-dvh max-h-none w-full max-w-none bg-canvas p-0 text-ink backdrop:bg-black/50 md:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <span className="text-sm font-semibold">{site.name}</span>
            <button
              type="button"
              onClick={closeMenu}
              className="inline-flex h-10 items-center rounded-[2px] border border-line-strong px-3 text-sm font-medium"
            >
              Cerrar
            </button>
          </div>
          <nav aria-label="Navegación móvil" className="flex flex-col gap-1 p-4">
            {site.nav.map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                end={item.href === '/'}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `rounded-[2px] px-3 py-3 text-base ${
                    isActive ? 'bg-surface font-semibold text-ink' : 'text-ink-muted'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto border-t border-line p-4">
            <a
              href={site.cvPath}
              download={site.cvFileName}
              className="block rounded-[2px] border border-line-strong px-3 py-3 text-sm font-semibold"
            >
              Descargar CV en PDF
            </a>
          </div>
        </div>
      </dialog>
    </header>
  )
}
