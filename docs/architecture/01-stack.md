# 01 · Stack, estructura y entornos

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.0 · **Fecha:** 2026-12-13
**Autor:** `arquitecto` · **Estado:** propuesto (validación pendiente de `lead` y `revisor`)
**Base:** `docs/requirements/01-vision.md` … `05-preguntas.md` (REQ-01…REQ-19, NFR-01…NFR-10, D-01…D-14, S-01…S-10, P-01…P-14).
**Contratos vinculantes derivados:** `02-modelo-datos.md`, `03-contratos-api.md`, `04-adrs.md`.

---

## 1. Contexto y restricciones que condicionan la decisión

| # | Restricción | Origen | Consecuencia arquitectónica |
|---|---|---|---|
| C-1 | React + Vite + TypeScript + Tailwind, compilado a estáticos | Restricción de proyecto | SPA que **se pre-renderiza en build**; sin servidor de aplicaciones |
| C-2 | Backend Node.js REST **solo** para contacto (validación, antispam, persistencia) | REQ-07, D-07 | Un único servicio con 2–3 rutas; runtime Node alojado fuera de Hostinger |
| C-3 | Hosting destino: Hostinger Single Web Hosting (compartido) | Restricción de proyecto | Sirve `public_html`: estáticos, `.htaccess`, MySQL, PHP. **Sin Node persistente** |
| C-4 | Presupuesto recurrente ≈ 0 (dominio + capa gratuita) | R-02, D-09, S-04 | Todo proveedor debe tener capa gratuita viable a tráfico bajo (S-09) |
| C-5 | SEO técnico obligatorio con metadatos en el HTML inicial | REQ-10, NFR-03, US-10 | Prerender por ruta; `sitemap.xml`, `robots.txt`, JSON-LD en el artefacto |
| C-6 | 404 reales con estado HTTP 404 | US-04, US-10, US-11 | `.htaccess` con `ErrorDocument 404`, **sin** catch-all a `index.html` |
| C-7 | WCAG 2.2 AA + Core Web Vitals vinculantes | NFR-01, NFR-02 | Presupuesto de rendimiento con gates de build/CI; patrones de accesibilidad normados |
| C-8 | Contenido editable por el autor en < 30 min | NFR-07, OB-04, RG-06 | Contenido en TS tipado + validación en build; cero CMS, cero lógica nueva por proyecto |
| C-9 | Español `es-CO`, sin analítica, blog fuera del MVP | D-03, D-04, D-05 | Sin scripts de terceros; CSP estricta; modelo de contenido preparado para fase 2 |
| C-10 | Autenticación, CMS, pagos y blog **fuera de alcance** | REQ-17…REQ-19 | Sin sesiones, sin `auth`, sin panel; el API no expone listados ni escrituras públicas |

**Tensión detectada y resuelta:** C-2 (Node.js) vs C-3 (hosting compartido sin Node persistente). Se resuelve con **arquitectura híbrida** — estáticos en Hostinger y API Node en un runtime serverless de capa gratuita — explicitada en `ADR-003` y `ADR-004`. Coste aceptado: un segundo proveedor, CORS y cold start (sección 12).

---

## 2. Resumen de decisiones

| Decisión | Elección | ADR |
|---|---|---|
| Frontend | React 19 + Vite 7 + TS 5.9 + Tailwind 4, build estático | ADR-001 |
| SEO / render | SSG por ruta con `vite-react-ssg` (fallback: prerender propio con `react-dom/server`) | ADR-002 |
| Backend | Node.js 22 en **Vercel Functions** (capa Hobby), handlers web-standard | ADR-003 |
| Base de datos | **PostgreSQL serverless (Neon)** capa gratuita | ADR-004 |
| Despliegue frontend | `public_html` + `.htaccess`; artefacto `dist/` versionado por release | ADR-005 |
| Antispam | Honeypot + tiempo de formulario + rate limit por hash de IP/email; sin CAPTCHA | ADR-006 |
| Contratos | `shared/contact-contract.ts` (Zod) como fuente de verdad ejecutable; OpenAPI documental | ADR-007 |
| Contenido | `src/content/**` tipado y validado en build | ADR-008 |
| Accesibilidad | Requisito arquitectónico con patrones y gates | ADR-009 |
| Secretos | `.env` local no versionado + variables en panel de proveedor | ADR-010 |
| Correo | Resend (HTTP API) con reintento por cron; el mensaje nunca depende del correo | ADR-011 |
| Privacidad | 12 meses de retención, sin IP/UA crudos, purga automatizada | ADR-012 |
| Tema | Script externo de arranque (sin inline) para CSP estricta y sin FOUC | ADR-013 |
| Imágenes y fuentes | `vite-imagetools` en build + fuentes autohospedadas con presupuesto cerrado | ADR-014 |

---

## 3. Stack final

Versiones objetivo; el **lockfile es la verdad** (`npm ci` en CI y en Vercel).

### 3.1 Frontend y build

| Componente | Versión | Rol | Justificación |
|---|---|---|---|
| `node` | 22 LTS (`>=22.11 <23`) | Runtime local, build y functions | LTS soportada por Vercel y por las herramientas de build |
| `npm` | 10+ | Gestor | Lockfile reproducible; sin pnpm/yarn por YAGNI |
| `react` / `react-dom` | 19.x | UI | Stack declarado por el autor (R-05) |
| `vite` | 7.x | Bundler y dev server | Estándar del ecosistema React; salida estática óptima |
| `typescript` | 5.9.x | Tipado | `strict: true` obligatorio |
| `tailwindcss` + `@tailwindcss/vite` | 4.x | Estilos | Configuración CSS-first; tokens del `README.md` como variables CSS |
| `vite-react-ssg` | 0.9.x | Prerender por ruta con head management | Genera HTML estático real por ruta sin SSR en runtime |
| `react-router` | versión *peer* que exija el SSG (6.x o 7.x) | Rutas, navegación, `useParams` | Requerido por el prerender; también resuelve navegación cliente |
| `vite-imagetools` | 7.x (sharp) | Variantes AVIF/WebP y `srcset` en build | Cumple NFR-01 sin pipeline externo |
| `markdown-it` | 14.x, `html: false` | Render de prosa larga (casos de estudio, privacidad) | Mantenibilidad del contenido (NFR-07) sin permitir HTML crudo |
| `zod` | 4.x | Validación de contenido y del contrato | Fuente única compartida con el API |
| `vitest` + `@testing-library/react` + `jsdom` + `axe-core` | últimas estables | Pruebas unitarias y de accesibilidad de componentes | Rápidas, mismo runner que Vite |
| `eslint` 9 + `typescript-eslint` 8 + `prettier` 3 | últimas estables | Calidad estática | Gate de CI |

### 3.2 Backend

| Componente | Versión | Rol |
|---|---|---|
| Node.js | 22 (`nodejs22.x` en Vercel) | Runtime de las funciones |
| Handlers | Web standard `(req: Request) => Promise<Response>` | Testeables sin SDK; portables a otro runtime (ADR-003) |
| `zod` | 4.x | Validación de entrada reutilizando `shared/contact-contract.ts` |
| `@neondatabase/serverless` | 1.x | Driver HTTP de Postgres, apto para serverless (sin pool TCP persistente) |
| `resend` | SDK HTTP (`fetch`, sin depender del SDK si es posible) | Correo transaccional |
| Vitest | — | Pruebas de contrato y de validación |

**Sin framework HTTP** (Express/Fastify/Nest). Con 3 rutas, un router de ~40 líneas + `URL` parsing es la opción más simple y sin dependencias (YAGNI).

### 3.3 Alternativas descartadas (resumen; detalle en ADRs)

| Alternativa | Motivo de descarte |
|---|---|
| Next.js (SSR/ISR) | Requiere runtime Node permanente; contradice C-1/C-3 y añade servidor que Hostinger no puede ejecutar |
| Astro | Excelente para contenido, pero el stack está fijado en React+Vite por el autor (C-1) y no aporta en 7 rutas |
| SPA pura (CSR) | Incumple REQ-10/NFR-03: HTML inicial sin metadatos ni contenido |
| PHP 8 + MySQL en Hostinger como backend principal | Viable y de coste 0, pero contradice C-2 (Node.js). Se mantiene como **plan B** con el mismo contrato (ADR-003) |
| Servicio de formularios externo (Formspree/Netlify Forms) | Contradice D-07 (persistencia propia y control de retención) |
| Headless CMS | Coste y mantenimiento; D-11 y REQ-18 lo excluyen |
| Marca de agua CAPTCHA (reCAPTCHA/hCaptcha) | Fricción, terceros y cookies; innecesario con el volumen esperado (ADR-006) |
| Cloudflare Workers + D1 | Técnicamente válido (sin cold start, sin restricción comercial), pero el runtime es JS con `nodejs_compat`, no Node.js puro (C-2). Documentado como migración de bajo coste |

---

## 4. Arquitectura de despliegue

```mermaid
flowchart LR
  U[Visitante] -->|HTTPS| CF[Cloudflare DNS/CDN<br/>opcional, TLS y caché]
  CF --> H[Hostinger Single Web Hosting<br/>public_html]
  H -->|HTML pre-renderizado, CSS, JS,<br/>imágenes, CV, .htaccess| U
  U -->|POST /api/contact<br/>JSON o form-urlencoded| V[Vercel Functions<br/>Node.js 22]
  V -->|SQL parametrizado| N[(Neon PostgreSQL<br/>capa gratuita)]
  V -->|HTTP API| R[Resend<br/>correo transaccional]
  R --> M[Buzón del autor]
  CR[Vercel Cron<br/>diario 04:00 UTC] -->|GET /api/cron/maintenance| V
  UP[Monitor de uptime] -->|GET /| H
  UP -->|GET /api/health| V
```

**Dominios:** `https://[DOMINIO]` (estáticos, Hostinger) y `https://api.[DOMINIO]` (CNAME → Vercel). Un subdominio propio, no `*.vercel.app`, para mantener CSP estricta (`connect-src 'self' https://api.[DOMINIO]`) y evitar dependencia de dominios de terceros en el contrato.

**Límite de confianza:** el navegador es no confiable (validación de cliente = ayuda); el API valida todo; la base de datos no se expone públicamente (sin conexiones remotas abiertas); el buzón del autor es el único destino de notificación.

---

## 5. Estructura de carpetas

Monorepo de **un solo paquete npm** (no workspaces: no aportan con un solo deploy de frontend y un solo conjunto de funciones).

```text
portafolio-sebastian/
├─ api/                          # Vercel Functions (Node.js). Sólo contacto, health y cron
│  ├─ contact.ts                 # POST/OPTIONS /api/contact
│  ├─ health.ts                  # GET/HEAD /api/health
│  ├─ cron/maintenance.ts        # GET /api/cron/maintenance (Bearer CRON_SECRET)
│  └─ _lib/                      # prefijo "_" = no genera ruta
│     ├─ router.ts               # método → handler, 405, OPTIONS
│     ├─ http.ts                 # json(), error(), cors(), requestId
│     ├─ db.ts                   # pool/cliente Neon parametrizado
│     ├─ throttle.ts             # ventana deslizante por bucket
│     ├─ contact-service.ts      # insert + idempotencia + notificación
│     ├─ email.ts                # Resend, timeouts y mapeo de errores
│     └─ log.ts                  # log estructurado sin datos personales
├─ shared/                       # Isomorfo: sólo tipos, esquemas y constantes
│  ├─ contact-contract.ts        # Zod + tipos + límites + códigos de error
│  └─ api-types.ts               # ApiSuccess/ApiFailure/HealthData
├─ src/                          # Aplicación React (navegador)
│  ├─ main.tsx                   # entrada SSG + hidratación
│  ├─ routes.tsx                 # manifiesto único de rutas (fuente de sitemap)
│  ├─ pages/
│  │  ├─ home/  projects/  project-detail/  about/  services/
│  │  ├─ contact/  contact-thanks/  privacy/  not-found/
│  ├─ components/
│  │  ├─ layout/                 # Header, Nav, MobileMenu, Footer, SkipLink, ThemeToggle
│  │  ├─ ui/                     # Button, Card, Badge, Prose, Field, Alert, Container
│  │  └─ seo/                    # buildHeadTags(), JsonLd, OgTags
│  ├─ content/                   # CONTENIDO EDITABLE POR EL AUTOR
│  │  ├─ site.ts                 # navegación, defaults SEO, versión de política
│  │  ├─ profile.ts              # datos de perfil, enlaces, CV, formación
│  │  ├─ services.ts             # 3–4 servicios
│  │  ├─ privacy.ts              # política de privacidad versionada
│  │  ├─ projects/
│  │  │  ├─ index.ts             # registro de proyectos (import + orden)
│  │  │  ├─ <slug>.ts            # un archivo por caso de estudio
│  │  │  └─ types.ts             # Project, CaseStudyBlock
│  │  └─ types.ts                # Profile, Service, RouteMeta, NavItem
│  ├─ lib/
│  │  ├─ seo.ts                  # RouteMeta → etiquetas (puro, usado en build y cliente)
│  │  ├─ format.ts               # Intl es-CO, fechas, textos
│  │  ├─ contact-client.ts       # fetch tipado al API + mapeo de errores
│  │  └─ theme.ts                # lectura/escritura de preferencia
│  ├─ styles/                    # tokens.css (@theme), base.css, print.css
│  └─ types/                     # augmentations locales
├─ public/                       # copiado tal cual al artefacto
│  ├─ theme-init.js              # arranque de tema (síncrono, externo, CSP-safe)
│  ├─ favicon.svg  apple-touch-icon.png  site.webmanifest
│  ├─ cv/<archivo>.pdf           # URL estable (US-08)
│  ├─ img/                       # retratos y portadas fuente (transformadas en build)
│  └─ og/                        # imágenes Open Graph 1200x630
├─ deploy/
│  └─ .htaccess                  # 404 real, cabeceras, caché; se copia a dist/ en build
├─ db/
│  ├─ migrations/0001_init.sql
│  └─ maintenance/purge.sql
├─ scripts/
│  ├─ validate-content.ts        # Zod + longitudes SEO + slugs + [PENDIENTE]
│  ├─ verify-build.ts            # 1 HTML por ruta, head completo, sin secretos
│  ├─ generate-sitemap.ts
│  └─ migrate.ts
├─ dist/                         # artefacto de despliegue (gitignored)
├─ docs/
├─ .github/workflows/ci.yml
├─ .env.example                  # sólo nombres y placeholders
├─ vercel.json
├─ vite.config.ts
├─ tsconfig.json  tsconfig.app.json  tsconfig.node.json
├─ index.html                    # plantilla base del prerender
└─ package.json
```

### 5.1 Límites entre módulos (reglas vinculantes, verificadas en CI)

| Regla | Verificación |
|---|---|
| `src/**` **no** importa `api/**` ni `db/**` | ESLint `no-restricted-imports` |
| `api/**` **no** importa `src/**` (ni siquiera tipos de contenido) | ESLint + revisión |
| `shared/**` es isomorfo: sin `node:*`, sin `fs`, sin `window`/`document` | ESLint `no-restricted-globals` + `vitest` en entorno node |
| `src/content/**` sólo importa `shared/**` (tipos) y `src/content/types.ts` | ESLint |
| Ningún secreto con prefijo `VITE_` | `verify-build.ts` (regex de claves) + revisión |
| Toda ruta pública nace en `src/routes.tsx` | `verify-build.ts` compara manifiesto ↔ HTML generado ↔ sitemap |

**Por qué:** el contrato (sección `03-contratos-api.md`) y el contenido son las dos únicas fuentes que frontend y backend comparten; cualquier cruce directo entre `src` y `api` rompe la independencia de despliegue.

---

## 6. Flujo de build y artefacto desplegable

### 6.1 Pipeline local/CI (orden obligatorio)

```text
1. npm ci
2. npm run typecheck        # tsc --noEmit en app y node (api/scripts)
3. npm run lint
4. npm run content:check    # Zod + SEO (≤60/≤160) + slugs únicos + enlaces + [PENDIENTE]
5. npm run test             # vitest (unitarios + contrato + axe de componentes)
6. npm run build            # vite-react-ssg → dist/ (HTML por ruta) + copia de public/
7. npm run sitemap          # dist/sitemap.xml desde el manifiesto de rutas
8. npm run verify:build     # gates del artefacto (6.3)
9. (CI) Lighthouse CI + axe sobre la URL de preview
```

Cualquier paso en rojo detiene el release (AGENTS.md, pre-commit check).

### 6.2 Qué produce el build

| Ruta | Salida en `dist/` | Estado HTTP servido |
|---|---|---|
| `/` | `index.html` | 200 |
| `/proyectos/` | `proyectos/index.html` | 200 |
| `/proyectos/<slug>/` | `proyectos/<slug>/index.html` | 200 |
| `/sobre-mi/` | `sobre-mi/index.html` | 200 |
| `/servicios/` | `servicios/index.html` | 200 |
| `/contacto/` | `contacto/index.html` | 200 |
| `/contacto/gracias/` | `contacto/gracias/index.html` (`noindex`) | 200 |
| `/privacidad/` | `privacidad/index.html` | 200 |
| 404 | `404.html` (raíz de `dist/`) | 404 vía `ErrorDocument` |
| SEO | `sitemap.xml`, `robots.txt` | 200 |
| Activos | `assets/<hash>.js`, `assets/<hash>.css` | 200, `immutable` |
| CV | `cv/<archivo>.pdf` | 200, `X-Robots-Tag: noindex` |
| Servidor | `.htaccess` (copiado de `deploy/.htaccess`) | — |

**Artefacto = contenido completo de `dist/`** (incluidos archivos que empiezan por punto). Se publica en `public_html/`. No se despliega nada más: `api/` va a Vercel por su propio camino.

**Nota sobre el 404:** la ruta `not-found` de React se prerenderiza y el build **copia** su HTML a `dist/404.html` en la raíz; no se genera `/404/index.html` (evita que `/404/` sea una URL pública). Ese archivo es el que sirve `ErrorDocument 404`, con estado HTTP 404 y `noindex`.

### 6.3 Gates del artefacto (`verify:build`)

1. Existe exactamente un `index.html` por ruta pública del manifiesto, y ninguno extra.
2. Cada HTML contiene: `<html lang>`, `<title>` (1, ≤60), `meta[name=description]` (1, ≤160), `link[rel=canonical]` absoluto con barra final, `og:title`, `og:description`, `og:image` absoluta 1200×630, `og:url`, `og:type`, `og:locale = es_CO`, `twitter:card`.
3. El inicio incluye `<script type="application/ld+json">` con `@type: Person`.
4. El contenido principal (H1 + textos) está en el HTML **sin ejecutar JS**.
5. `sitemap.xml` = conjunto de rutas del manifiesto (sin `404`, sin `gracias`); `robots.txt` referencia el sitemap.
6. No hay `[PENDIENTE]` en `dist/` cuando `STRICT_CONTENT=1` (release), y sí se permite en `dev`.
7. Ningún HTML/JS contiene patrones de secreto (`sk_`, `postgres://`, `re_`, `DATABASE_URL`).
8. `dist/.htaccess` contiene `ErrorDocument 404`, `DirectoryIndex index.html`, `Options -MultiViews`, HSTS, CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
9. Peso por ruta dentro de presupuesto (sección 11).

### 6.4 Publicación y rollback

| Aspecto | Decisión |
|---|---|
| Transporte | FTPS/SFTP con `lftp` desde GitHub Actions (o File Manager para releases manuales) |
| Atomicidad | Publicación en `releases/<YYYYMMDD-HHMM>/`, conmutación de `public_html` por enlace simbólico si el plan lo permite; si no, subida por diferencia + copia previa |
| Rollback | Conservar las 2 releases anteriores comprimidas (`release-<n>.zip` en carpeta privada del hosting); restaurar = descomprimir sobre `public_html` (≤ 5 min). Procedimiento y ensayo en `docs/devops/04-release.md` |
| Versionado | `package.json` `version` + `VITE_APP_VERSION` estampada en `dist/version.json` y en `/api/health` |
| Invalidación | HTML con `Cache-Control: must-revalidate`; activos con hash e `immutable`; purga de caché de Cloudflare si se usa CDN |

---

## 7. Entornos y configuración

| Entorno | Frontend | API | Base de datos | Correo |
|---|---|---|---|---|
| **local** | `npm run dev` (Vite, `http://localhost:5173`) | `vercel dev` (`http://localhost:3000`) | Rama Neon `dev` (o Postgres local opcional) | Resend en modo test / sin envío (`EMAIL_DRIVER=log`) |
| **preview (CI)** | Build efímero, Lighthouse CI sobre `dist/` servido localmente | No requerido | No requerido (las pruebas de API usan dobles) | Deshabilitado |
| **producción** | `public_html` en Hostinger | Vercel Functions | Neon `main` | Resend con dominio verificado |

**Reglas de configuración**

- El artefacto es **específico por entorno**: `VITE_SITE_URL` y `VITE_API_BASE_URL` se fijan en build. Sólo hay un build de producción.
- `.env.example` lista **nombres** con placeholders `[SECRETO]` / `https://api.[DOMINIO]`; nunca valores reales (ADR-010).
- `.env*` no se versiona (excepto `.env.example`). `.gitignore` debe cubrir `.env`, `.env.*` salvo `.env.example`, `dist/`, `node_modules/`, `*.log`.
- Los valores de producción viven en **Vercel → Settings → Environment Variables** y en el panel de Hostinger para lo que aplique; nada en el repositorio.

| Variable | Dónde | Secreto | Uso |
|---|---|---|---|
| `VITE_SITE_URL` | build (frontend) | No | Canonical, OG, sitemap |
| `VITE_API_BASE_URL` | build (frontend) | No | `action` del formulario y `fetch` |
| `VITE_APP_VERSION` | build (frontend) | No | Pie/version.json |
| `DATABASE_URL` | Vercel | **Sí** | Postgres (cadena *pooled*, TLS) |
| `RESEND_API_KEY` | Vercel | **Sí** | Envío de notificación |
| `CONTACT_TO_EMAIL` | Vercel | **Sí** (dato personal) | Destino de notificación |
| `CONTACT_FROM_EMAIL` | Vercel | No | Remitente verificado |
| `CONTACT_FROM_NAME` | Vercel | No | Nombre visible del remitente |
| `IP_HASH_PEPPER` | Vercel | **Sí** | HMAC del bucket de rate limit |
| `ALLOWED_ORIGINS` | Vercel | No | Lista separada por comas |
| `CRON_SECRET` | Vercel | **Sí** | Autoriza `/api/cron/maintenance` |
| `EMAIL_DRIVER` | Vercel | No | `resend` \| `log` |
| `STRICT_CONTENT` | CI/build | No | `1` en release: falla si queda `[PENDIENTE]` |

---

## 8. Scripts npm (contrato con DevOps y CI)

| Script | Efecto |
|---|---|
| `dev` | Vite dev server (frontend) |
| `api:dev` | `vercel dev` (frontend + functions + env local) |
| `build` | build SSG → `dist/` |
| `build:analyze` | build + reporte de tamaño (`rollup-plugin-visualizer`) |
| `preview` | sirve `dist/` localmente con fallback deshabilitado (simula Apache) |
| `typecheck` | `tsc --noEmit -p tsconfig.app.json && tsc --noEmit -p tsconfig.node.json` |
| `lint` / `lint:fix` | ESLint (incluye reglas de límites entre módulos) |
| `format:check` | Prettier |
| `content:check` | `scripts/validate-content.ts` |
| `sitemap` | genera `dist/sitemap.xml` y `dist/robots.txt` |
| `verify:build` | `scripts/verify-build.ts` (gates 6.3) |
| `test` / `test:watch` / `test:coverage` | Vitest |
| `db:migrate` | aplica migraciones pendientes |
| `db:status` | lista migraciones aplicadas |
| `db:purge` | purga manual (retención / derechos) |
| `ci` | `typecheck && lint && content:check && test && build && sitemap && verify:build` |

**Requisito local:** Node 22 LTS, npm 10+, Git. Windows/PowerShell soportado; rutas sin dependencias nativas salvo `sharp` (binarios precompilados, `npm ci` los resuelve). Verificación: `node -v` → `v22.x`; `npm run ci` en verde antes del primer commit de implementación.

---

## 9. Límites de Hostinger y cómo los resuelve la arquitectura

| Limitación real del plan compartido | Impacto si se ignora | Cómo la resuelve esta arquitectura |
|---|---|---|
| Sin Node.js persistente (sin proceso de larga duración, sin `npm start`) | El API no puede vivir en Hostinger | API en Vercel Functions (serverless, por invocación) — ADR-003 |
| Sólo estáticos, `.htaccess` y PHP/MySQL | Riesgo de intentar servir SSR | HTML pre-renderizado en build; cero SSR en runtime — ADR-002 |
| Apache/LiteSpeed: sin catch-all, los 404 deben ser reales | Soft-404 (200 con página de error) rompe US-04/US-10 | `ErrorDocument 404 /404.html`; **no** se usa rewrite a `index.html`; URLs con barra final y `index.html` por directorio — ADR-005 |
| Sin acceso a MySQL remoto fiable (IP dinámicas del serverless) | Exponer la BD a `0.0.0.0/0` viola NFR-05 | Postgres gestionado fuera de Hostinger con TLS — ADR-004 |
| Límites de correo saliente de los buzones del hosting | Notificaciones bloqueadas o marcadas como spam | Resend por HTTP API con dominio verificado — ADR-011 |
| Caché del servidor (LiteSpeed) puede servir HTML obsoleto | Contenido viejo tras publicar | `Cache-Control: max-age=0, must-revalidate` en HTML; activos con hash `immutable` |
| Subida de archivos sólo por File Manager/FTP | Release manual propensa a error | Artefacto `dist/` + release numerado + rollback documentado (6.4) |
| Cron limitado en el plan | Purga de retención no ejecutada | Cron de Vercel (diaria) contra `GET /api/cron/maintenance`; script SQL manual como respaldo |
| TLS gratuito por hPanel (Let's Encrypt) | HSTS prematuro rompe el sitio | HSTS **después** de verificar HTTPS y redirección 301; sin `preload` en MVP |

---

## 10. Presupuesto de rendimiento, imágenes y fuentes

### 10.1 Presupuesto medible (gates, no deseos)

| Métrica | Presupuesto | Dónde se verifica |
|---|---|---|
| LCP (p75, móvil 4G simulada) | **< 2,5 s** | Lighthouse CI + PageSpeed sobre producción |
| INP (p75) | **< 200 ms** | CrUX/PageSpeed; local con interacciones medidas |
| CLS (p75) | **< 0,1** | Lighthouse CI |
| TTFB (p95) | < 1 s | Medición externa sobre `/` |
| JS inicial por ruta (gzip) | ≤ **95 KB** | `build:analyze` + gate en CI |
| CSS total (gzip) | ≤ **20 KB** | Gate en CI |
| Fuentes (woff2 subset latino) | ≤ **60 KB** total, 1 archivo preferido | Gate en CI |
| Imagen LCP | ≤ **120 KB** en el ancho usado | Reporte de build |
| Peso total del inicio | ≤ **600 KB** | Gate en CI |
| Respuesta del API (p95) | ≤ 1,5 s (cold ≤ 3 s) | Logs de Vercel |

**Decisiones que sostienen el presupuesto:** HTML pre-renderizado (LCP sin esperar JS), sin librerías de UI ni de animación, sin analítica ni terceros, CSS único con Tailwind purgado, y **code-splitting por ruta**: `zod` sólo entra en el chunk de `/contacto/` y `markdown-it` sólo en las rutas de prosa (`/proyectos/<slug>/`, `/privacidad/`), de modo que el inicio nunca paga esos pesos.

### 10.2 Imágenes

- Originales en `public/img/` (fuente única, alta calidad, no se sirve directamente).
- `vite-imagetools`: AVIF (preferido) + WebP (fallback), anchos `[320, 640, 960, 1280]`, calidad 55–65, `srcset` + `sizes` por componente.
- **Dimensiones explícitas** (`width`/`height`) siempre → CLS 0 por imágenes.
- Hero/retrato: `fetchpriority="high"`, sin `loading="lazy"`; resto `loading="lazy" decoding="async"`.
- Texto alternativo **obligatorio** y descriptivo; decorativas con `alt=""` y `aria-hidden`.
- Open Graph: `public/og/*.jpg` 1200×630, ≤ 200 KB, generadas una vez (herramienta externa o script puntual, **no** parte del build) y versionadas en el repositorio.

### 10.3 Fuentes

- Autohospedadas (sin Google Fonts: privacidad y una conexión menos).
- Una familia, preferiblemente variable, **subset latino**, `woff2`.
- `<link rel="preload" as="font" type="font/woff2" crossorigin>` de un único archivo crítico.
- `font-display: swap` + métricas de fallback (`size-adjust`, `ascent-override`) para minimizar CLS.
- La familia concreta la decide `diseno`; la arquitectura sólo impone el mecanismo y el presupuesto.

### 10.4 Tema claro/oscuro (R-04, REQ-09)

- Tokens del `README.md` como variables CSS en `:root` y `[data-theme="dark"]`, expuestos a Tailwind con `@theme`.
- `public/theme-init.js` (~0,4 KB, síncrono en `<head>`) lee `localStorage` y `prefers-color-scheme` y fija `document.documentElement.dataset.theme` **antes del primer pintado** → sin FOUC.
- Es un archivo externo, no inline: permite `script-src 'self'` sin hashes (ADR-013).
- `<meta name="color-scheme" content="light dark">`; el control conmuta y persiste; si no hay preferencia guardada, sigue al sistema.

---

## 11. Dependencias externas y coste operativo

| Servicio | Plan | Límites relevantes | Coste | Riesgo si cambia |
|---|---|---|---|---|
| Hostinger (Single Web Hosting) | Contratado por el autor | Almacenamiento y tráfico del plan; sin Node | Ya pagado por el autor (dominio + hosting) | Bajo: el artefacto es estático y portable a cualquier hosting |
| Vercel Functions | Hobby (gratis) | ~100 GB-h de ejecución/mes, 1M invocaciones, 2 cron jobs diarios, logs de corta retención, **uso no comercial** | 0 € | Medio: si se considera comercial o se agota, migrar a Cloudflare Workers (handlers ya son web-standard) |
| Neon PostgreSQL | Free | ~0,5 GB, *autosuspend* tras inactividad, ventana de restauración corta | 0 € | Medio: cold start de BD (~100–300 ms) y sin backups de largo plazo → dump mensual manual |
| Resend | Free | ~3.000 correos/mes, 100/día, dominio verificado requerido | 0 € | Bajo: alternativa Brevo (300/día) con el mismo `email.ts` |
| Cloudflare (DNS/CDN, opcional) | Free | — | 0 € | Bajo: se puede desactivar el proxy sin cambiar el artefacto |
| Uptime monitor (Better Stack/UptimeRobot) | Free | Comprobaciones cada 3–5 min | 0 € | Bajo |

**Coste operativo total del MVP: 0 € recurrentes** más el hosting/dominio ya asumidos por el autor. Coste real: tiempo de mantenimiento del autor (edición de contenido) y dependencia de 2 proveedores gratuitos (Vercel + Neon).

### 11.1 Observabilidad mínima (NFR-08)

- **Logs estructurados** en JSON: `{ts, level, event, requestId, route, method, status, durationMs, errorCode}`. **Nunca** nombre, email, mensaje, IP ni user-agent.
- `X-Request-Id` devuelto en cada respuesta (UUID v4); el mismo id en logs.
- `GET /api/health`: comprueba DB (`SELECT 1`, timeout 2 s) y presencia de configuración de correo (sólo booleanos); 200/503.
- Monitor externo: `/` (Hostinger) y `/api/health` (Vercel), alerta por correo.
- Indicadores manuales (SQL) documentados en `02-modelo-datos.md` §9: mensajes/día, `notified_at IS NULL`, tamaño de tablas.

---

## 12. Riesgos técnicos (con mitigación)

| ID | Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|---|
| RT-01 | Cold start del API (función + BD) percibido por el usuario | Media | Medio | Bundle mínimo, driver HTTP, `keepalive` no aplica; spinner + timeout 10 s; p95 objetivo 1,5 s. Aceptado: ≤ 10 envíos/mes |
| RT-02 | `vite-react-ssg` no soporta Vite 7 / React 19 en el momento de implementar | Media | Alto | Spike en H1; **plan B** documentado en ADR-002 (prerender propio con `react-dom/server` + manifiesto de rutas). El contrato de salida (HTML por ruta) no cambia |
| RT-03 | `Vercel` Hobby prohíbe uso comercial | Baja | Medio | Sitio personal sin venta directa; si se monetiza → Cloudflare Workers (mismo handler web-standard) o plan pago |
| RT-04 | Neon *autosuspend* + límite de conexiones | Media | Bajo | Driver HTTP (sin pool persistente), 1 query por petición, transacción corta |
| RT-05 | Spam supera honeypot + rate limit | Media | Medio | Validación estricta, límites por IP/email, revisión semanal; escalar a Turnstile (sin cookies, ver ADR-006) sólo con evidencia |
| RT-06 | Publicación manual en Hostinger pisa archivos o deja estado inconsistente | Media | Medio | Release numerada + copia previa + `verify:build` tras subir + smoke test; rollback ≤ 5 min |
| RT-07 | LiteSpeed sirve HTML cacheado tras publicar | Media | Bajo | HTML `must-revalidate`; purga de caché en el panel; verificación en smoke test |
| RT-08 | Correo entra en spam (dominio nuevo) | Media | Medio | SPF, DKIM y DMARC en DNS; remitente verificado; enlace de respuesta al email del visitante |
| RT-09 | CSP estricta rompe un recurso (p. ej., estilo inline) | Media | Medio | Despliegue progresivo (`Content-Security-Policy-Report-Only` en preview), checklist de QA, política sin `unsafe-inline` para scripts |
| RT-10 | Fuga de datos personales por logs o errores | Baja | Alto | Redacción en `log.ts`, catálogo de errores sin PII, prohibición de `console.log` con payload (regla ESLint) |
| RT-11 | Pérdida de mensajes por fallo de BD | Baja | Alto | La confirmación al usuario sólo se emite tras `COMMIT`; el fallo devuelve 503 con canal alternativo (email del autor) |
| RT-12 | Deriva entre documentación y código | Media | Medio | `shared/contact-contract.ts` como fuente ejecutable + pruebas de contrato (ADR-007) |

---

## 13. Supuestos declarados por `arquitecto`

| ID | Supuesto | Impacto si es falso |
|---|---|---|
| AS-01 | Hostinger Single Web Hosting permite `.htaccess` con `mod_headers`, `mod_rewrite`, `ErrorDocument` y `DirectoryIndex` (Apache o LiteSpeed compatible) | Habría que mover cabeceras y 404 a Cloudflare Workers/Transform Rules; el artefacto HTML no cambia |
| AS-02 | El autor puede crear un subdominio `api.[DOMINIO]` y apuntarlo por CNAME a Vercel | Se usaría `*.vercel.app` con `connect-src` y `form-action` ampliados; peor CSP |
| AS-03 | El dominio permite editar DNS (SPF/DKIM/DMARC para Resend) | Correo no verificable → Brevo o envío SMTP del hosting (peor fiabilidad) |
| AS-04 | Volumen de contactos ≤ 100/mes | Los límites gratuitos de Vercel/Neon/Resend siguen siendo holgados |
| AS-05 | Node 22 LTS es aceptable en local y en Vercel | Ajustar `engines` y `runtime` a 20/24 sin cambios de código |
| AS-06 | El autor puede ejecutar `npm` en su equipo | Sin build local; el release dependería de CI (más fricción) |
| AS-07 | `es-CO` como `lang` satisface NFR-09 (US-10 dice `lang="es"`) | Si `producto` exige literalmente `es`, es un cambio de una constante (ver preguntas al lead) |

---

## 14. Enlaces

- Modelo de datos y retención: `02-modelo-datos.md`
- Contrato del API y tipos compartidos: `03-contratos-api.md`
- Decisiones y consecuencias: `04-adrs.md`
- Orden de construcción: `05-plan-implementacion.md`
