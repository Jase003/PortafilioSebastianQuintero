import { Link } from 'react-router-dom'
import { site } from '@/content/site'
import { profile } from '@/content/profile'

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="mx-auto grid w-full max-w-5xl gap-8 px-5 py-12 sm:px-8 md:grid-cols-3">
        <div>
          <p className="text-sm font-semibold text-ink">{site.name}</p>
          <p className="mt-2 max-w-xs text-sm text-ink-muted">{profile.role}</p>
          <p className="mt-4 text-xs text-ink-muted">© {year} · Todos los derechos reservados</p>
        </div>

        <nav aria-label="Navegación del pie">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
            Navegación
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {site.nav.map((item) => (
              <li key={item.href}>
                <Link to={item.href} className="text-ink-muted hover:text-ink">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/privacidad/" className="text-ink-muted hover:text-ink">
                Privacidad
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
            Enlaces
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a href={site.cvPath} download={site.cvFileName} className="text-ink-muted hover:text-ink">
                CV en PDF
              </a>
            </li>
            {profile.links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  rel="noopener noreferrer"
                  target="_blank"
                  className="text-ink-muted hover:text-ink"
                >
                  {link.label}
                </a>
              </li>
            ))}
            {profile.links.length === 0 ? (
              <li className="font-mono text-xs text-ink-muted">[PENDIENTE: enlaces públicos]</li>
            ) : null}
          </ul>
        </div>
      </div>
    </footer>
  )
}
