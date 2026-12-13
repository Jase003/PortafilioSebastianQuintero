# Portafolio — Sebastián Quintero

Portafolio web profesional construido con **React 19 + Vite 7 + TypeScript + Tailwind CSS 4**, pre-renderizado por ruta (SSG) y desplegado como estáticos en **Hostinger Single Web Hosting**. El único backend es una API Node para el formulario de contacto, alojada en Vercel Functions, con PostgreSQL serverless (Neon) y notificación por correo.

- Requisitos y criterios de aceptación: [`docs/requirements/`](docs/requirements/)
- Arquitectura, contratos y ADRs: [`docs/architecture/`](docs/architecture/)
- Sistema visual y accesibilidad: [`docs/design/`](docs/design/)
- CI, entornos y release: [`docs/devops/`](docs/devops/)

## Estado

MVP implementado con **contenido provisional**: todos los datos pendientes están marcados `[PENDIENTE]` en `src/content/`. El sitio se publica con `noindex` hasta que el contenido real esté completo; el release se construye con `STRICT_CONTENT=1`, que falla si queda algún marcador.

## Requisitos

- Node.js 22 LTS o superior
- npm 10+
- Git

## Puesta en marcha

```bash
npm ci
npm run dev          # http://localhost:5173
npm run ci           # typecheck + lint + content + tests + build + sitemap + verify
```

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo (Vite) |
| `npm run build` | Valida contenido, genera HTML por ruta en `dist/` y ejecuta el postbuild (`.htaccess` + `404.html`) |
| `npm run preview` | Sirve el artefacto generado |
| `npm run typecheck` | Verifica tipos de aplicación y de scripts/API |
| `npm run lint` | ESLint con reglas de accesibilidad |
| `npm run content:check` | Valida el contenido tipado, longitudes SEO y marcadores `[PENDIENTE]` |
| `npm test` | Pruebas unitarias y de contrato |
| `npm run sitemap` | Genera `dist/sitemap.xml` y `dist/robots.txt` |
| `npm run verify:build` | Gates del artefacto: metadatos, canonical, OG, 404, `.htaccess`, secretos |
| `npm run assets` | Regenera Open Graph, icono y PDF de CV provisional |
| `npm run ci` | Pipeline completo, el mismo que ejecuta GitHub Actions |

## Estructura

```text
api/        Vercel Functions: /api/contact, /api/health, /api/cron/maintenance
shared/     Contrato Zod y tipos del API (isomorfo)
src/        Aplicación React: páginas, componentes, contenido tipado, estilos
public/     Archivos estáticos: theme-init.js, CV, imágenes Open Graph
deploy/     .htaccess que se copia a dist/ en el build
db/         Migraciones y purga de retención
scripts/    Validación de contenido, sitemap, verificación y smoke tests
docs/       Requisitos, arquitectura, diseño, QA, revisión y release
```

## Editar contenido

Todo el contenido vive en `src/content/` y está tipado. Para añadir un proyecto:

1. Crea `src/content/projects/<slug>.ts` con el esquema `Project`.
2. Regístralo en `src/content/projects/index.ts`.
3. Ejecuta `npm run content:check`. El build falla si falta un campo, si el resumen supera 160 caracteres o si el título no cabe en 60.

Los textos de perfil, servicios y política de privacidad están en `profile.ts`, `services.ts` y `privacy.ts`. La versión de la política que se registra con cada mensaje se define en `site.ts`.

## Variables de entorno

Copia `.env.example` y rellena los valores. Las variables `VITE_*` son públicas y se fijan en build; el resto son secretos del backend y viven en el panel de Vercel.

## Despliegue (resumen)

1. **Frontend:** subir el contenido de `dist/` (incluido `.htaccess`) a `public_html` de Hostinger.
2. **API:** desplegar `api/` en Vercel con las variables de entorno y el CNAME `api.[DOMINIO]`.
3. **Base de datos:** aplicar `db/migrations/0001_init.sql` en Neon con `npm run db:migrate` (requiere `DATABASE_URL`).
4. **DNS:** `api.[DOMINIO]` → Vercel; dominio raíz → Hostinger; SPF/DKIM/DMARC para el correo transaccional.

El procedimiento completo, los smoke tests y el rollback están en [`docs/devops/04-release.md`](docs/devops/04-release.md) y [`docs/devops/05-checklist-release.md`](docs/devops/05-checklist-release.md).

## Accesibilidad y rendimiento

- WCAG 2.2 AA como requisito: contraste, foco visible, navegación por teclado, formularios con errores anunciados.
- Presupuesto: LCP < 2,5 s, INP < 200 ms, CLS < 0,1 en móvil.
- Tema claro/oscuro con preferencia persistente y sin parpadeo (`public/theme-init.js`).

## Paleta canónica

Los 14 colores base están fijados en `src/styles/tokens.css` y `docs/design/tokens.json`. No se añaden colores fuera de los tokens; los derivados (`--accent-on-strong`, `--border-strong`, `--focus-ring`, `--overlay-scrim`) existen por requisitos medidos de contraste.

```css
:root {
  --bg-primary: #FFFFFF;
  --bg-surface: #F8F9FA;
  --border-subtle: #E4E4E7;
  --accent-primary: #880000;
  --accent-hover: #660000;
  --accent-text: #880000;
  --text-primary: #000000;
  --text-secondary: #52525B;
}

[data-theme='dark'] {
  --bg-primary: #0A0A0A;
  --bg-surface: #141414;
  --border-subtle: #262626;
  --accent-primary: #880000;
  --accent-hover: #B30000;
  --accent-text: #FF4D4D;
  --text-primary: #FFFFFF;
  --text-secondary: #A3A3A3;
}
```

## Licencia

Uso personal. El contenido y la identidad pertenecen a su autor.
