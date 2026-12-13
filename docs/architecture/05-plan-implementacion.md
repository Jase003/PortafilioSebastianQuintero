# 05 · Plan de implementación

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.2 · **Fecha:** 2026-12-13
**Autor:** `arquitecto` · **Estado:** propuesto
**Uso:** `lead` lo usa para secuenciar y comitear; `frontend`, `backend` y `devops` para saber qué construir y en qué orden; `qa` para saber qué verificar en cada hito.

> **Revisión 1.1 (2026-12-13).** Cambian criterios de "listo", no el orden de los hitos: (1) presupuesto de JS inicial **110 KB gzip por ruta** (ADR-015); (2) H5 verifica presupuestos de tiempo 9/2/8 s, `POLICY_VERSION`, precedencia de IP, rate limit de salud, catch-all `/api/*` y correo degradado; (3) H8 mide y anota el presupuesto con el artefacto real. La implementación de `feat/portfolio-mvp` ya cubre estos criterios; la revisión los hace verificables para `qa` y `revisor`.
>
> **Revisión 1.2 (2026-12-13).** Se añade **H10** (refactor presentacional y optimización de estilos, ADR-016) como hito **posterior** a H9. El orden H0–H9 **no cambia** y ninguno de sus gates se relaja: H10 es un hito de deuda técnica con presupuesto de **no regresión** sobre las cifras medidas (CSS 7,0 KB gzip, JS 106,92 KB gzip, 240 pruebas) y sin cambio visual.

---

## 1. Principios del plan

1. **Desplegar desde el primer día.** H0 termina con el dominio respondiendo (página provisional `noindex`, 404 real y cabeceras), de modo que el riesgo de despliegue se elimina antes de escribir UI.
2. **Rebanadas verticales.** Cada hito entrega algo verificable en producción, no capas horizontales a medias.
3. **Contenido y contrato antes que pulido.** El modelo de contenido (H2) y el contrato del API (H5, ya definido en `03-contratos-api.md`) son prerequisitos de la UI que los consume.
4. **El contacto es el único backend.** Se construye una vez, con pruebas, y no se amplía.
5. **Cada hito cierra con gates**, no con "ya funciona en local".

---

## 2. Hitos

### H0 — Base técnica y despliegue mínimo

| Aspecto | Detalle |
|---|---|
| **Objetivo** | Repositorio construible, artefacto publicable y hosting validado (incluido el 404 real) |
| **Rutas** | `/` (página provisional `noindex`), `404.html` |
| **Archivos** | `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/main.tsx`, `src/styles/tokens.css`, `.htaccess` (`deploy/.htaccess`), `.env.example`, `scripts/verify-build.ts` (esqueleto), `.github/workflows/ci.yml`, `vercel.json` (esqueleto) |
| **Construye** | Toolchain (Vite+React+TS+Tailwind+ESLint+Prettier+Vitest), pipeline `npm run ci`, publicación en `public_html`, cabeceras y redirecciones |
| **Listo cuando** | `https://[DOMINIO]/` responde 200; `https://[DOMINIO]/no-existe` responde **404** con `Content-Type: text/html`; HSTS/`nosniff`/`Referrer-Policy`/`Permissions-Policy`/CSP presentes; `/` envía `X-Robots-Tag: noindex` mientras no haya contenido real; `npm run ci` en verde; rollback ensayado |
| **Cubre** | Soporte de US-10 y US-11 (404 real), NFR-04, NFR-08, DEP-03 |
| **Riesgo** | Compatibilidad de `.htaccess` en LiteSpeed (AS-01) |

### H1 — Shell accesible, tema y página de inicio

| Aspecto | Detalle |
|---|---|
| **Objetivo** | Navegación completa, tema sin FOUC, inicio con contenido real y primer prerender funcionando |
| **Rutas** | `/` pre-renderizada con head completo |
| **Componentes** | `components/layout/{SkipLink,Header,Nav,MobileMenu,Footer,ThemeToggle}`, `ui/{Button,Container,Card,Prose}`, `seo/{buildHeadTags,JsonLd}`, `pages/home/*` |
| **Archivos** | `src/routes.tsx`, `src/lib/seo.ts`, `src/lib/theme.ts`, `public/theme-init.js`, `src/content/site.ts`, `src/content/profile.ts` (mínimo viable, `[PENDIENTE]` permitido en dev) |
| **Construye** | Manifiesto de rutas, prerender con `vite-react-ssg` (o plan B ADR-002), layout con landmarks, skip link, menú móvil accesible, tema claro/oscuro, hero con dos CTA, JSON-LD `Person` |
| **Listo cuando** | HTML sin JS contiene nombre, rol, propuesta y los dos CTA (US-01); `Tab` desde el inicio enfoca "Saltar al contenido" (US-02); menú móvil con foco atrapado y `Escape` (US-02); sin FOUC en tema oscuro forzado; axe 0 violaciones críticas; LCP del hero ≤ 2,5 s en móvil simulado; `title` ≤ 60 y `description` ≤ 160 |
| **Cubre** | US-01, US-02, US-09, parte de US-10 |
| **Depende de** | H0; contenido de perfil (P-01) para textos reales |

### H2 — Modelo de contenido y validación en build

| Aspecto | Detalle |
|---|---|
| **Objetivo** | Que añadir un proyecto no requiera tocar componentes y que el contenido inválido rompa el build, no producción |
| **Archivos** | `src/content/types.ts`, `src/content/projects/{types.ts,index.ts}`, `src/content/services.ts`, `src/content/privacy.ts`, `scripts/validate-content.ts`, `scripts/generate-sitemap.ts`, `scripts/verify-build.ts` (completo) |
| **Construye** | Esquemas Zod de `Profile`, `Project`, `Service`, `RouteMeta`, `PrivacyPolicy`; registro de proyectos; `content:check`; generación de `sitemap.xml`/`robots.txt`; gates 6.3 de `01-stack.md` |
| **Listo cuando** | `npm run content:check` falla con un proyecto sin `summary` o con `title` > 60; `sitemap.xml` se genera sólo desde el manifiesto; `verify:build` detecta un HTML sin canonical; `STRICT_CONTENT=1` falla con `[PENDIENTE]` |
| **Cubre** | NFR-07, ‑09; soporte de US-03, US-04, US-10, US-12 |
| **Depende de** | H1; P-02 (proyectos) para datos reales, no para el mecanismo |

### H3 — Proyectos: listado, filtros y caso de estudio

| Aspecto | Detalle |
|---|---|
| **Objetivo** | La ruta principal de la audiencia primaria (reclutador técnico) |
| **Rutas** | `/proyectos/`, `/proyectos/<slug>/` (una por proyecto publicado) |
| **Componentes** | `pages/projects/{ProjectList,ProjectCard,ProjectFilters,EmptyState}`, `pages/project-detail/{CaseStudy,CaseStudyNav,ProjectLinks}`, `ui/Badge` |
| **Construye** | Tarjetas con resumen ≤ 160, tecnologías y enlaces condicionales; filtro por tipo/tecnología sin recarga, estado sin resultados y "limpiar filtro"; orden destacados → fecha desc; caso de estudio con las 5 secciones, enlaces y navegación anterior/siguiente; `404` real para slug inexistente; `og:type=article` y JSON-LD `BreadcrumbList` opcional |
| **Listo cuando** | Filtro perceptible por lector de pantalla (estado activo anunciado); 320 px sin scroll horizontal; `h1` único por página; slug inexistente → 404 con estado HTTP 404; prev/next correctos en los extremos (sin enlaces rotos); metadatos propios del proyecto |
| **Cubre** | US-03, US-04, REQ-03, REQ-04, REQ-11 |
| **Depende de** | H2; contenido de 2 casos (P-02, DEP-05) |

### H4 — Sobre mí, servicios, CV y privacidad

| Aspecto | Detalle |
|---|---|
| **Objetivo** | Cerrar la ruta de conversión freelance y el cumplimiento legal previo al formulario |
| **Rutas** | `/sobre-mi/`, `/servicios/`, `/privacidad/` |
| **Componentes** | `pages/about/{Profile,Education,Skills,Approach}`, `pages/services/{ServiceList,ServiceCard,ServiceProcess}`, `pages/privacy/PrivacyPolicy`, `ui/CvDownloadLink` |
| **Construye** | Bio honesta con formación y semestre; habilidades agrupadas; catálogo de 3–4 servicios con incluye/no incluye/proceso/plazo y CTA a `/contacto/?motivo=freelance&servicio=<id>`; descarga de CV con URL estable y nombre legible; política con responsable, finalidad, datos, plazo de 12 meses, base legal, derechos y fecha de actualización |
| **Listo cuando** | El CV descarga un PDF con nombre legible desde inicio, sobre mí y contacto (US-08); cada servicio enlaza al contacto con `servicio` válido; la política identifica los 6 elementos exigidos (US-12); `noindex` en `/cv/` vía `X-Robots-Tag`; ningún texto ficticio |
| **Cubre** | US-05, US-06, US-08, US-12 (parte), REQ-05, REQ-06, REQ-08 |
| **Depende de** | H2; contenido (P-07, P-10, DEP-07) |

### H5 — API de contacto (backend)

| Aspecto | Detalle |
|---|---|
| **Objetivo** | Servicio mínimo, validado, limitado y con persistencia garantizada |
| **Rutas** | `POST/OPTIONS /api/contact`, `GET/HEAD/OPTIONS /api/health`, `GET /api/cron/maintenance`, catch-all `/api/*` → `404` |
| **Archivos** | `shared/contact-constants.ts`, `shared/contact-contract.ts`, `shared/api-types.ts`, `api/contact.ts`, `api/health.ts`, `api/[...path].ts`, `api/cron/maintenance.ts`, `api/_lib/{router,http,config,deadline,db,throttle,contact-service,email,log}.ts`, `db/migrations/0001_init.sql`, `db/maintenance/purge.sql`, `scripts/migrate.ts`, `vercel.json` |
| **Construye** | Validación Zod, honeypot y tiempo mínimo, throttle por IP/email en BD, idempotencia con índice único, inserción transaccional, notificación Resend desacoplada con reintento y degradación sin configuración, purga a 12 meses/24 h, healthcheck con `SELECT 1` y rate limit propio, presupuesto de tiempo por ruta, CORS por lista blanca, `X-Request-Id`, logs sin PII |
| **Listo cuando** | Pruebas en verde para: 200 nuevo y 200 duplicado, 422 por cada campo límite, `consent_required`, 429 tras el umbral con `Retry-After`, 403 por origen, 413 por cuerpo > 16 KB, 415 por tipo no soportado, 405 con `Allow`, 503 con BD caída, mensaje persistido y `notified_at NULL` con correo caído; migración aplica sobre base vacía; `/api/health` 200/503. **Criterios de 1.1:** presupuesto agotado antes del `COMMIT` → `503` con `Retry-After` y después → `200` sin notificar; `POLICY_VERSION` definida y distinta → `422` `policyVersion`; precedencia de IP con cabeceras malformadas → se descarta el valor; `/api/health` 60/min → `429` con `Retry-After` y fail-open si el contador falla; `/api/ruta-inexistente` → `404` con `ApiFailure`, `Vary: Origin` y CORS; sin clave/remitente/destinatario → `200`, `notified_at NULL`, `notification_error_code = email_not_configured` |
| **Cubre** | REQ-07 (backend), NFR-04, NFR-05, US-07, US-11 (error de servidor), REQ-12 (persistencia del consentimiento) |
| **Depende de** | ADR-003/004 aprobados; cuenta Vercel + Neon + Resend; DEP-06 |

### H6 — Formulario en el frontend

| Aspecto | Detalle |
|---|---|
| **Objetivo** | Que el formulario sea usable, accesible y no pierda datos ante errores |
| **Rutas** | `/contacto/`, `/contacto/gracias/` |
| **Componentes** | `pages/contact/{ContactForm,FieldGroup,FormStatus,ErrorSummary,ConsentField,HoneypotField}`, `pages/contact-thanks/Thanks`, `lib/contact-client.ts` |
| **Construye** | Formulario con `<form action>` absoluto al API (rama sin JS), interceptación con `fetch` + `Idempotency-Key`, validación de ayuda con el mismo esquema, mapeo de `code` a microcopy, resumen de errores con foco al primer campo inválido, conservación de valores, `role="status"` para éxito, preselección de motivo/servicio por query, enlace a privacidad junto al consentimiento, canal alternativo (email) ante 5xx |
| **Listo cuando** | Envío válido → confirmación anunciada y fila en BD; error de validación → foco al primer campo y `aria-describedby`; sin JS → 303 a `/contacto/gracias/` con los válidos y 422 HTML con los inválidos; doble clic no duplica; 429 muestra tiempo de espera; consentimiento vacío bloquea; axe 0 violaciones; contraste y objetivos táctiles conformes |
| **Cubre** | US-07, US-11, US-12 (consentimiento), REQ-07 (cliente), REQ-11 |
| **Depende de** | H5; H4 (privacidad); `diseno` para estados |

### H7 — SEO técnico, Open Graph y contenido final

| Aspecto | Detalle |
|---|---|
| **Objetivo** | Cumplir REQ-10 de extremo a extremo y retirar el `noindex` provisional |
| **Archivos** | `src/lib/seo.ts` (completo), `public/og/*.jpg`, `scripts/generate-sitemap.ts`, `src/content/**` (textos definitivos) |
| **Construye** | Metadatos únicos por ruta, canonical con barra final, OG 1200×630 por página, `twitter:card`, `sitemap.xml` con `lastmod`, `robots.txt` coherente, JSON-LD `Person` + `WebSite`, `noindex` sólo en `/contacto/gracias/`, `lang="es-CO"`, favicons y `theme-color` |
| **Listo cuando** | Recorrido de las 7 rutas: `title` y `description` únicos y dentro de longitud; canonical correcto; OG válido en un validador externo; sitemap sin `404` ni `gracias`; `robots.txt` referencia el sitemap; se retira el `noindex` global; HTML sin JS contiene el contenido principal |
| **Cubre** | US-10, REQ-10, NFR-03, NFR-09 |
| **Depende de** | H1–H4; contenido definitivo (BR-01) |

### H8 — Endurecimiento

| Aspecto | Detalle |
|---|---|
| **Objetivo** | Demostrar OB-03 (calidad técnica) y NFR-04/NFR-05 con evidencia |
| **Trabajo** | Revisión final de CSP (sin `unsafe-inline`; cada script inline con su hash SHA-256), prueba de abuso (100 peticiones automatizadas → 429), prueba de accesibilidad manual (teclado, NVDA/VoiceOver), Lighthouse CI en las 7 rutas, **medición y anotación del presupuesto de JS (110 KB gzip por ruta, desglose de `01-stack.md` §10.1.1) y del peso del inicio (600 KB)**, `npm audit`, revisión de logs sin PII, prueba de caída del correo (incluido el caso "sin configuración") y de la BD, verificación de retención con datos de prueba |
| **Listo cuando** | Lighthouse ≥ 95 rendimiento y 100 accesibilidad/SEO/buenas prácticas en móvil; LCP/INP/CLS en verde; JS inicial medido ≤ 110 KB gzip por ruta con el desglose anotado; 0 violaciones axe; informe de abuso sin falsos positivos sobre un humano; evidencia archivada en `docs/qa/` |
| **Cubre** | NFR-01, NFR-02, NFR-04, NFR-05, OB-03 |

### H9 — Release y operación

| Aspecto | Detalle |
|---|---|
| **Objetivo** | Publicación controlada y operable por una persona |
| **Trabajo** | Checklist de release, smoke tests (200/404/health/formulario real), ensayo de rollback, monitor de uptime, documentación en `docs/devops/` (infraestructura, CI/CD, entornos, release), verificación de SPF/DKIM/DMARC, `pg_dump` inicial y calendario mensual, prueba cronometrada de "añadir un proyecto" (< 30 min, NFR-07) |
| **Listo cuando** | Release publicada con smoke tests en verde; rollback ejecutado en ensayo; monitor alertando; runbook de purga y derechos del titular documentado; ensayo de edición de proyecto cronometrado y registrado |
| **Cubre** | OB-01, OB-04, OB-05, NFR-08, REQ-12 (operación) |

### H10 — Refactor presentacional y optimización de estilos (post-MVP, sin cambio visual)

Hito de deuda técnica derivado de `docs/requirements/07-arquitectura-componentes.md`; se ejecuta **después** de H9 y no altera el orden ni los gates de H0–H9.

| Aspecto | Detalle |
|---|---|
| **Objetivo** | Separar contenedor y presentación en las 7 rutas con datos y eliminar duplicación de clases y CSS muerto, **sin cambiar el producto** (ADR-016) |
| **Alcance** | `src/pages/<ruta>/<Page>.tsx` (7 contenedores), `src/components/sections/**`, `src/components/ui/{ButtonLink,Card,Pill,Section,SectionHeader,Field}.tsx`, `src/routes.tsx` (solo rutas de import), `src/styles/{base,tokens,print}.css`, `src/main.tsx` (orden de imports de CSS), `src/components/layout/Header.tsx` (solo cambio de clase `.nav-bar`/`.nav-item-active`, sin separar el componente) y `eslint.config.js` (regla de límites). `ThemeToggle` no se toca; `ThanksPage` y `NotFoundPage` **no** se separan pero migran sus botones a la primitiva |
| **Precondición** | El `lead` resuelve el WIP local del autor (R-ARQ-05: `HomePage.tsx`, `ProjectCard.tsx`, `base.css`, `content/profile.ts`, `content/projects/proyecto-academico-2.ts`) antes del primer cambio |
| **Construye** | Orden de `08` §6.1, un commit por paso: **0** baseline (capturas + `git rev-parse HEAD` + gzip); **1** limpieza CSS sin tocar TSX (mover `@media print` a `print.css`, borrar `.glass-surface` y sus fallbacks, regla de error duplicada, `--glass-bg`, `padding: auto`, declaraciones sobrescritas de `.mobile-menu`); **2** `.nav-bar` + `.nav-item-active` y consumo de `--duration-*`; **3** primitivas y migración del inicio; **4** migración de Proyectos → Servicios → Sobre mí → Detalle → Gracias/Privacidad/404; **5** `Field` + corte de `ContactForm` y del resto de cortes presentacionales; **6** gates. Además: renombrado a `<Page>.tsx` con actualización de `routes.tsx` y de `ContactPage.a11y.test.tsx` → `ContactPageContainer.a11y.test.tsx`, y regla ESLint de límites (imports y hooks) |
| **Listo cuando** | AC-ARQ-01…AC-ARQ-17 verificados con evidencia: `npm run ci` en verde y `npm run smoke` en verde o declarado no verificable con motivo (S-ARQ-10); **7 contenedores** (`pages/<ruta>/<Page>.tsx`) con **0 `className`** (excepci�n documentada: ContactPage) y **0** contenedores en `sections`/`ui`; en `components/{sections,ui}` solo `import type` de `@/content` y `@/lib`, sin `import.meta.env` y sin hooks; **CSS ≤ 6,6 KB gzip** (objetivo ≤ 6,4) y **JS inicial ≤ 106,92 KB gzip** (techo 110) medidos sobre `dist/`; **≥ 240 pruebas**, 0 `skip`/`only`; AC-ARQ-05 (DOM normalizado sin `class` idéntico) y AC-ARQ-06 (`verify:build` y metadatos); **90 capturas** (9 rutas × 2 temas × 320/360/768/1024/1440 px con `prefers-reduced-motion: reduce`) y 4 PDF de impresión comparados con 0 píxeles, con el registro archivado en `docs/qa/` (los binarios no se comitean); `package.json` y lockfile sin altas |
| **No incluye** | Cambios de estilo, copy, metadatos, contrato de API, modelo de datos, CSP ni despliegue; separar `Header` (`Should` en `07` §3.4); añadir la sección 2×2 de servicios al inicio (`R-ARQ-12` la registra como deriva documental); y los defectos que cambiarían píxeles y `08` §1.3 deja fuera (F-01 cabecera no cápsula, F-02/F-03/F-04 densidades y radios, F-05 `accent-[…]`, F-08 `⚠` frente a icono, F-10 borde de 2 px) |
| **Cubre** | NFR-07, OB-04, RG-06, RG-08; mantiene NFR-01/NFR-02/NFR-03 por no regresión |
| **Depende de** | H0–H9 cerrados; ADR-016 aceptado; WIP resuelto; `diseno` confirma que el refactor no reinterpreta valores |
| **Riesgo** | Deriva visual (R-ARQ-03, RT-16), clases dinámicas no generadas (R-ARQ-04), props pasamanos (RT-14), imports rotos en pruebas (RT-17), pérdida de texto al unificar mapeos (R-ARQ-07) |

---

## 3. Mapeo historias → hitos

| Historia | Hito(s) | Verificación principal |
|---|---|---|
| US-01 Inicio | H1 | HTML sin JS con hero y 2 CTA |
| US-02 Navegación y pie | H1 | Teclado, `aria-current`, enlaces reales |
| US-03 Listado de proyectos | H3 | Tarjetas, filtro, estado vacío |
| US-04 Caso de estudio | H3 | 5 secciones, prev/next, 404 real |
| US-05 Sobre mí | H4 | Bio honesta, foto con alt |
| US-06 Servicios | H4 | 3–4 servicios, CTA con `servicio` |
| US-07 Contacto funcional | H5 + H6 | Persistencia, validación, antispam, a11y |
| US-08 Descarga de CV | H4 | URL estable, nombre legible |
| US-09 Tema claro/oscuro | H1 | Sin FOUC, persistencia, contraste |
| US-10 SEO técnico | H1 + H7 | Metadatos, OG, sitemap, JSON-LD |
| US-11 404 y estados | H0 + H6 | 404 real, error de servidor con alternativa |
| US-12 Privacidad | H4 + H5 + H6 | Política, consentimiento, retención |
| US-13…US-16 (fase 2/3) | — | Fuera de este plan; contrato reservado (§10.7 de `02-modelo-datos.md`) |

---

## 4. Trazabilidad REQ → implementación prevista

| REQ | Implementación prevista (rutas y archivos) | Hito |
|---|---|---|
| REQ-01 | `src/pages/home/`, `src/content/profile.ts` | H1 |
| REQ-02 | `src/components/layout/{Header,Nav,MobileMenu,Footer,SkipLink}`, `src/content/site.ts` | H1 |
| REQ-03 | `src/pages/projects/{ProjectList,ProjectFilters,ProjectCard}`, `src/content/projects/index.ts` | H3 |
| REQ-04 | `src/pages/project-detail/*`, `src/content/projects/<slug>.ts` | H3 |
| REQ-05 | `src/pages/about/*`, `src/content/profile.ts` | H4 |
| REQ-06 | `src/pages/services/*`, `src/content/services.ts` | H4 |
| REQ-07 | `src/pages/contact/*`, `api/contact.ts`, `api/_lib/*`, `shared/contact-contract.ts`, `db/migrations/0001_init.sql` | H5 + H6 |
| REQ-08 | `src/components/ui/CvDownloadLink.tsx`, `public/cv/<archivo>.pdf` | H4 |
| REQ-09 | `src/components/layout/ThemeToggle.tsx`, `public/theme-init.js`, `src/styles/tokens.css` | H1 |
| REQ-10 | `src/lib/seo.ts`, `src/components/seo/*`, `scripts/generate-sitemap.ts`, `public/og/*` | H1 + H7 |
| REQ-11 | `src/pages/not-found/`, `404.html`, `src/pages/contact/FormStatus.tsx`, `deploy/.htaccess` | H0 + H6 |
| REQ-12 | `src/pages/privacy/*`, `src/content/privacy.ts`, `api/cron/maintenance.ts` | H4 + H5 |
| REQ-13…REQ-16 | No implementados (fase 2/3) | — |
| REQ-17…REQ-19 | Explícitamente ausentes (no hay rutas ni tablas) | — |

| NFR | Evidencia prevista |
|---|---|
| NFR-01 | Gates de presupuesto en CI + Lighthouse CI (H8) |
| NFR-02 | axe en componentes + auditoría manual (H1, H6, H8) |
| NFR-03 | `verify:build` + auditoría de metadatos (H7) |
| NFR-04 | CSP/cabeceras en `.htaccess` (H0), pruebas de abuso y validación (H5, H8) |
| NFR-05 | Modelo sin IP/UA (H5), logs con lista blanca (H5), purga (H5), evidencia de retención (H8) |
| NFR-06 | Matriz de viewports y navegadores (H8) |
| NFR-07 | `content:check` + ensayo cronometrado de edición (H2, H9) |
| NFR-08 | Estáticos + monitor de uptime + healthcheck (H0, H5, H9) |
| NFR-09 | `lang="es-CO"`, `Intl` es-CO, COP si hay precios (H1, H7) |
| NFR-10 | Política y consentimiento versionado (H4, H6) |

---

## 5. Orden de commits sugerido (para `lead`)

Secuencia atómica con Conventional Commits; un commit por unidad verificada, no por hito completo:

```text
chore(tooling): scaffold vite react typescript tailwind project
ci(build): add typecheck lint content-check and build pipeline
chore(deploy): add htaccess security headers and 404 handling
feat(ui): add accessible shell with navigation theme toggle and skip link
docs(arch): ...                     # este paquete de arquitectura
feat(content): add typed content model with build validation
feat(projects): add project listing filters and case study pages
feat(about): add profile services and cv download
feat(privacy): add privacy policy and consent copy
feat(api): add contact endpoint with validation throttling and persistence
feat(api): add health endpoint and scheduled maintenance job
feat(contact): wire accessible contact form with error mapping
feat(seo): add per-route metadata open graph sitemap and json-ld
perf(a11y): close lighthouse accessibility and performance gates
chore(release): add rollback runbook and smoke tests
# H10 — refactor sin cambio visual (ADR-016); se ejecuta después de H9
refactor(ui): extract section, header, card, pill and button primitives
refactor(pages): split route containers from presentational sections
chore(lint): enforce presentational import boundaries
style(css): remove dead rules and give nav glass an owner
```

Regla: no se comitea un hito sin sus gates en verde (AGENTS.md, pre-commit check).

---

## 6. Riesgos de secuencia y decisiones pendientes

| Riesgo | Hito afectado | Mitigación |
|---|---|---|
| `vite-react-ssg` incompatible con Vite 7/React 19 | H1 | Spike en las primeras 2 h; plan B de ADR-002 sin cambio de contrato |
| Contenido real no disponible (P-01, P-02) | H1, H3, H7 | Se construye con `[PENDIENTE]` en dev; `STRICT_CONTENT=1` bloquea el release, no el desarrollo |
| Proveedor gratuito (Vercel/Neon/Resend) no aprobado o no disponible | H5 | Plan B PHP/MySQL con el mismo contrato; Cloudflare Workers como migración barata |
| DNS del dominio no permite `api.[DOMINIO]` ni registros de correo | H5, H9 | Usar `*.vercel.app` (ampliando `connect-src`/`form-action`) y Brevo como correo |
| `.htaccess` no soportado como se espera | H0 | Mover cabeceras/redirecciones a Cloudflare Transform Rules; el HTML no cambia |
| Pulido visual antes de contenido | H1–H4 | Orden fijo: contenido (H2) antes de UI que lo consume; `revisor` valida |
| El refactor de H10 se convierte en cambio visual encubierto | H10 | Copia literal de clases; prohibido corregir desviaciones previas; gate de paridad (diff normalizado de HTML + capturas) y `qa` como árbitro |
| Divergencia de nombres entre `07` (requisito) y `08` (diseño): `HeroSection`/`Hero`, `ProjectsFilterBar`/`ProjectFilters`, `CvLink`/`quiet-underline`, `FieldError`/`Field.error` | H10 | Tabla de sinónimos en ADR-016: un archivo por corte, nombre del requisito y props de `08` §5.2; `diseno` y `producto` alinean inventarios sin cambio de código |

---

## 7. Checklist de "listo para release" (resumen ejecutable)

- [ ] `npm run ci` en verde (typecheck, lint, content:check, test, build, sitemap, verify:build).
- [ ] `dist/` con un HTML por ruta; sin `[PENDIENTE]`; sin secretos; `.htaccess` con `[DOMINIO]` resuelto y hashes CSP.
- [ ] `.htaccess` con HSTS, CSP (sin `unsafe-inline`, con hashes), `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `ErrorDocument 404`, `DirectoryIndex`.
- [ ] 404 real verificado con `curl -sI`; `/proyectos/<slug>` redirige a `/<slug>/`.
- [ ] `/api/ruta-inexistente` → `404` con `ApiFailure` y CORS (catch-all).
- [ ] Metadatos únicos, canonical, OG 1200×630 y JSON-LD `Person` en el HTML servido.
- [ ] `sitemap.xml` y `robots.txt` coherentes; `noindex` sólo donde corresponde.
- [ ] JS inicial medido ≤ 110 KB gzip por ruta (inicio de referencia: 105,5 KB) y peso del inicio ≤ 600 KB, con la medición anotada.
- [ ] Formulario: envío válido persistido, `422`/`429`/`503` verificados, sin JS → 303.
- [ ] API responde dentro de su presupuesto (contacto 9 s, salud 2 s, cron 8 s) y devuelve `503` con `Retry-After` al agotarse, no un timeout de plataforma.
- [ ] `/api/health` 200/503 con rate limit de 60/min; correo no configurado reportado como `degraded` y mensaje persistido.
- [ ] Retención: purga ejecutada por cron con evidencia; `contact_throttle` vacío tras 24 h.
- [ ] Monitor de `/` y `/api/health` activo; alerta probada.
- [ ] Rollback ensayado; release anterior disponible.
- [ ] Auditoría manual de teclado y lector de pantalla registrada en `docs/qa/`.
- [ ] Ensayo cronometrado de "añadir un proyecto" < 30 min registrado.
