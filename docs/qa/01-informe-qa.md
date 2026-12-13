# QA · Informe de verificación del MVP

**Producto:** Portafolio web profesional de Sebastián Quintero
**Rama:** `feat/portfolio-mvp` · **Commit verificado:** `0cd6074` (`chore(lint): ignore docs folder in eslint`)
**Fecha:** 2026-12-13 · **Autor:** `qa`
**Alcance:** US-01…US-12, NFR-01…NFR-10, contrato `03-contratos-api.md`, accesibilidad `05-accesibilidad.md`, formulario `04-formulario-y-estados.md`, artefacto `dist/` y gates de release `docs/devops/05-checklist-release.md`.
**Estado del contenido:** MVP con marcadores `[PENDIENTE]` y `noindex` global provisional. Eso se registra como **condición de release**, no como defecto de código.

---

## 1. Veredicto

**RECHAZADO — cambios requeridos.**

- **Bloqueantes:** ninguno.
- **Altos:** 1 (`QA-001`, cliente de contacto sin timeout ni idempotencia reutilizable).
- **Medios:** 12 · **Bajos:** 10.

El producto está muy cerca de "aprobado con observaciones": build, contrato del API, 404 real, metadatos, contraste y respuesta a 320 px están verificados con evidencia. Lo que impide aprobar son defectos de **comportamiento del formulario** (contrato §7.1/§7.2), un **gate de evidencia engañoso** (`smoke` valida `/api/health` contra un servicio ajeno) y desviaciones de los estados/microcopy que el propio diseño declara vinculantes. Detalle completo en [`02-defectos.md`](./02-defectos.md).

> Nota de proceso: al inicio de la revisión la rama estaba en `3bbecc8`; durante la ejecución entraron 7 commits (`3bbecc8..0cd6074`). **Todas las cifras de este informe corresponden a `0cd6074`** (CI, build y `dist/` regenerados a las 02:45).

---

## 2. Evidencia ejecutada

| # | Comando / método | Resultado real |
|---|---|---|
| E1 | `npm run ci` (typecheck → lint → content:check → test → build → sitemap → verify:build) | **Verde**. `content:check OK — 2 proyectos, 4 servicios, 6 rutas`; **15 archivos de test, 189 tests pasados**; build SSG de 10 documentos; `postbuild: .htaccess copiado (dominio: example.com, 10 hashes CSP)`; `sitemap: 8 URLs`; `verify:build OK — 9 páginas verificadas` |
| E2 | `npm run serve:dist` (ya había un servidor en `http://localhost:4173`, PID 6132) | Sirve `dist/` actual |
| E3 | `npm run smoke` | `smoke OK — 13 comprobaciones` (incluye `/ruta-que-no-existe/ → 404`) |
| E4 | `Invoke-WebRequest` sobre 8 rutas | `/` 200 · `/proyectos/` 200 · `/proyectos/proyecto-academico-9/` **404** · `/ruta-inexistente/` **404** · `/404.html` 200 · `/contacto/gracias/` 200 · `/sitemap.xml` 200 · `/robots.txt` 200. El 404 devuelve el documento de error (`<h1>Esta página no existe</h1>`, 8 135 bytes), no un soft-404 |
| E5 | Script jsdom+axe-core sobre los 10 documentos de `dist/` | **0 violaciones** de axe en todas las páginas. `color-contrast` no evaluable en jsdom (se midió en navegador real, E8). `landmark-one-main` y `page-has-heading-one` quedan en `incomplete` por falta de layout en jsdom; se verificaron a mano (E6) |
| E6 | Inspección estructural del HTML renderizado | Exactamente 1 `<main id="contenido" tabindex="-1">`, 1 banner, 1 `<footer>`, 1 H1 y 0 saltos de jerarquía en las 10 páginas (las páginas con `<header>` de sección lo anidan dentro de `<main>`/`<article>`, por lo que no hay dos banners); todos los `<nav>` etiquetados; 0 ids duplicados; skip link primero; `lang="es-CO"` |
| E7 | Verificación de hashes CSP contra los `<script>` inline reales | **10 hashes en CSP, 10 usados, 0 sin cubrir**; `script-src`/`style-src` sin `unsafe-inline`; `unsafe-inline` solo aparece en comentarios del `.htaccess` |
| E8 | Navegador real (Chromium 152, vía herramienta de navegador) | 0 errores de consola en las 9 rutas (solo el 404 esperado); contraste calculado elemento a elemento en **claro y oscuro** en 7 rutas: **0 pares por debajo de 4,5:1 / 3:1**; sin scroll horizontal a 320/360/768/1024/1440 px en las 8 rutas; sin cookies; solo `localStorage.theme`; 6 peticiones de red, todas al mismo origen |
| E9 | Formulario en navegador con `fetch` simulado (422/429/500/red/200 y doble envío) | Resumen `role="alert"` + foco al primer campo inválido + `aria-invalid` + `aria-describedby` + valores conservados; 429 con `aria-disabled` (sin cuenta atrás, QA-007); doble envío → **1 sola petición**; éxito → foco al H2 y `role="status"`. Defectos en QA-001/004/005/006/007/008/009 |
| E10 | API real (handler `api/contact.ts` + dobles de `api/_lib/testing.ts`, sin red ni credenciales) | `200` válido · `200 duplicate:true` con el mismo `Idempotency-Key` · `422 validation_error` con `fields` · `422 consent_required` · `429` con `Retry-After: 60` · `403 forbidden_origin` · `413` · `415` · `405` con `Allow: OPTIONS, POST` · `204` preflight CORS · honeypot → `200` y **0 filas** · `303` a `/contacto/gracias/` (rama sin JS) · `422` HTML mínimo (rama sin JS) · `503` con `Retry-After` · `200` con correo caído. Cabeceras: `X-Request-Id`, `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `nosniff`, `Vary: Origin`, sin `Set-Cookie` |
| E11 | `STRICT_CONTENT=1 npm run verify:build` | **Falla** con `el HTML publicado contiene [PENDIENTE]` (gate de contenido operativo) |
| E12 | `npm audit` | 12 hallazgos: **2 critical** (vitest/tinypool, solo dev), **3 high** (react-router ReDoS, vite-imagetools/sharp), 7 moderate |
| E13 | Pesos y rendimiento | gzip: HTML inicio 3,7 KB · CSS 6,3 KB · JS `app` 75,6 KB + `client` 65,4 KB = **141 KB** · fuente 48,4 KB · total ≈ 199 KB. En localhost: FCP 96 ms, LCP 96 ms (un `<p>` del hero), **CLS 0**, 0 long tasks |
| E14 | Integridad del artefacto | 0 assets referenciados inexistentes; 0 enlaces internos rotos; 0 `href="#"`; 0 lorem ipsum; 0 enlaces con `[PENDIENTE]`; 0 `target="_blank"` sin `rel="noopener noreferrer"` |

**Scripts auxiliares usados (temporales, no forman parte del entregable):** auditoría axe/CSP sobre `dist/`, verificación de estructura/encabezados, integridad de enlaces y ejecución del handler del API con dobles. Se eliminaron al cerrar el informe; todos los resultados se transcriben en la tabla anterior y en `02-defectos.md`.

---

## 3. Matriz de aceptación US-01…US-12

Leyenda: **CUMPLE** · **PARCIAL** (cumple con desviación registrada) · **NO CUMPLE** · **NO VERIFICABLE** (con motivo).

| US | Estado | Verificación y evidencia |
|---|---|---|
| **US-01** Inicio con propuesta de valor | **CUMPLE** | Hero con nombre, rol ("Desarrollador web · Estudiante de ingeniería") y propuesta de una línea (E6/E8); "Ver proyectos" → `/proyectos/` y "Hablemos" → `/contacto/` (enlaces reales en HTML); contenido completo sin JS (SSG, E4); sin lorem ipsum y con `[PENDIENTE]` explícito. Observación O-01: hay un tercer enlace de acción ("Descargar CV en PDF") dentro del mismo bloque; el criterio literal pide "exactamente dos CTA" |
| **US-02** Navegación y pie | **PARCIAL** | Encabezado con Inicio, Proyectos, Sobre mí, Servicios, Contacto y `aria-current="page"` correcto en las 10 páginas (E6). Enlaces profesionales: `profile.links = []` → pie muestra `[PENDIENTE: enlaces públicos]` (**NO CUMPLE por contenido**). Enlaces externos con `rel="noopener noreferrer"` cuando existan y 0 `href="#"` (E14). Skip link es el primer enfocable del DOM y apunta a `#contenido` (E6), pero **la activación por teclado y la visibilidad del foco NO son verificables** con las herramientas disponibles (ver §7). Menú móvil: `<dialog>`, `aria-expanded`/`aria-controls`, apertura con foco en "Cerrar", body bloqueado y **foco devuelto al botón** al cerrar (E8). El CV no está en la cabecera de escritorio (solo en el menú móvil y en el pie) → QA-016 |
| **US-03** Listado de proyectos | **CUMPLE** | Tarjetas con título, resumen (≤160 validado por `content:check`), tecnologías y "Ver caso de estudio"; repositorio/demo solo si existen (no existen). Filtro por tipo sin recarga, `role="status"` con el conteo ("2 proyectos en esta vista"), estado sin resultados con "Limpiar filtro" (probado: `/personales` → "0 proyectos", limpiar → 2). Orden destacado → año desc (`sortedProjects`). 320 px sin desbordamiento (E8). Escenario "menos de 2 proyectos": **NO VERIFICABLE** con el contenido actual, aunque el código lo contempla |
| **US-04** Caso de estudio | **CUMPLE** | 5 secciones (Contexto y problema, Mi rol, Decisiones y alternativas, Resultado, Aprendizajes), enlaces a repositorio/demo condicionales, navegación anterior/siguiente con extremos sin enlaces rotos, `title`/`description`/OG propios, H1 único y `/proyectos/<slug-inexistente>/` → **404 real** (E4). "Verificabilidad de afirmaciones": **NO VERIFICABLE** (contenido `[PENDIENTE]`) |
| **US-05** Sobre mí | **PARCIAL** | Bio, formación (programa/institución/semestre), habilidades agrupadas y enfoque ✓; honestidad ("Estoy en formación y prefiero decirlo") ✓; `[PENDIENTE]` listados ✓. **NO CUMPLE**: no existe fotografía (placeholder `<div>` con `[PENDIENTE: fotografía]`), por lo que el criterio "la foto tiene texto alternativo descriptivo" no se puede satisfacer → condición de contenido + QA-021 |
| **US-06** Servicios | **PARCIAL** | 4 servicios (rango 3–4) con a quién va dirigido, incluye, no incluye, proceso y criterio de precio ("cotización por proyecto…"); CTA a `/contacto/?motivo=freelance&servicio=<id>` con los 4 ids válidos y preselección probada (E8). **NO CUMPLE**: `timeframe` es `[PENDIENTE: plazo estimado]` en los 4 → falta el plazo estimado (contenido pendiente) |
| **US-07** Formulario funcional | **PARCIAL** | Cliente: validación al enviar, resumen con enlaces a cada campo, foco al primer campo inválido, `aria-invalid`, `aria-describedby`, valores conservados, consentimiento obligatorio y vacío por defecto (E9). Servidor: contrato completo verificado (E10) y 57 pruebas de contrato. Idempotencia: **falla el lado cliente** (QA-001). Sin JS: el API responde `303`/`422` correctamente (E10) pero el `<form action>` del artefacto es relativa (`/api/contact`) → en Hostinger acabaría en 404 (**NO VERIFICABLE extremo a extremo**, QA-002). Persistencia + correo real: **NO VERIFICABLE** (sin Neon/Resend). Accesibilidad del formulario: ver QA-004…QA-006 |
| **US-08** Descarga de CV | **CUMPLE** | Enlaces en inicio, sobre mí, contacto (pie) y menú móvil; `download="Sebastian-Quintero-CV.pdf"`; PDF válido (`%PDF-1.4`, 1 página) con URL estable `/cv/sebastian-quintero-cv.pdf` y `X-Robots-Tag: noindex` para `/cv/` en `.htaccess`. Texto del enlace del pie: "CV en PDF" (no "Descargar CV en PDF") → O-02. El PDF es un **documento provisional** (condición de release) |
| **US-09** Tema claro/oscuro | **CUMPLE** | Sin preferencia guardada se respeta `prefers-color-scheme` (sistema oscuro → `data-theme="dark"`); elección persistida entre rutas y recargas; `theme-init.js` externo y síncrono en `<head>` antes del CSS → **sin FOUC por construcción** (la captura del primer pintado no es medible, ver §7); contraste 0 fallos en ambos temas; control 40×40 con `aria-pressed` y nombre que anuncia la acción. Desviación: el cambio de tema **anima** colores (QA-010) y el nombre accesible no es constante (O-03) |
| **US-10** SEO técnico | **PARCIAL** | `title` único 29–55 caracteres y `description` única 49–125 en las 10 páginas; canonical absoluto; OG/Twitter completos con `og:image` **1200×630 real** (30 924 B, PNG 1200×630); `sitemap.xml` con `lastmod` y 8 URLs; `robots.txt` con `Sitemap:` y `Disallow` de `/contacto/gracias/` y `/cv/`; `lang="es-CO"`; un H1 por página; 404 real. **NO CUMPLE**: el JSON-LD `Person` no incluye `image` y `sameAs` está vacío (`{"@type":"Person",…,"sameAs":[]}`) |
| **US-11** 404 y estados | **PARCIAL** | 404 con estado HTTP real, mensaje breve, enlaces a Inicio/Proyectos/Contacto y cabecera/pie conservados (E4). Estados anunciados con `role="alert"`/`role="status"` y foco gestionado en éxito (E9). **NO CUMPLE**: ante error de servidor no hay canal alternativo real (sin `mailto`) ni botón "Reintentar", y el error de red se presenta con el texto de 503 → QA-008 |
| **US-12** Privacidad | **PARCIAL** | Enlace a `/privacidad/` junto a la casilla y **antes** de enviar; consentimiento vacío por defecto y bloqueo con explicación; minimización (solo nombre, correo, motivo, servicio opcional y mensaje); política con fecha de actualización y las 6 secciones exigidas. **NO CUMPLE por contenido**: responsable (`[PENDIENTE: nombre completo y documento…]`) y canal de derechos (`[PENDIENTE: correo de privacidad]`) no están definidos |

### Defectos que afectan a varias historias

| ID | Severidad | Afecta |
|---|---|---|
| QA-001 | High | US-07, contrato §7.1/§7.2 |
| QA-004…QA-009 | Medium | US-07, US-11, `04-formulario-y-estados.md` §3–§6 |
| QA-010 | Medium | US-09, A11Y-MOT-04 |
| QA-011, QA-012 | Medium | NFR-01/NFR-04, gate de release C |

---

## 4. Requisitos no funcionales

| NFR | Estado | Evidencia / motivo |
|---|---|---|
| **NFR-01 Rendimiento** | **PARCIAL** | CLS **0** medido en navegador real; LCP 96 ms y FCP 96 ms en localhost sin throttling (no representativos de 4G); LCP es texto; solo se precarga el subset latin (1 `preload`, 1 único `woff2`, 48 KB < 60 KB); `font-display: swap`; sin `<style>` inline; sin imágenes. **NO VERIFICABLE** LCP/INP/CLS p75 en móvil 4G (sin Lighthouse/throttling; el tool está bloqueado por permisos). **Incumple presupuesto interno**: JS inicial 141 KB gzip frente a 95 KB del checklist de release (QA-011). Falta `size-adjust` de la fuente de reserva (O-04) |
| **NFR-02 Accesibilidad** | **PARCIAL** | axe 0 violaciones; contraste real 0 fallos en ambos temas; landmarks, H1 único, jerarquía, listas, etiquetas y `aria-*` verificados; `prefers-reduced-motion` implementado (CSS); reflow sin scroll horizontal a 320 px y con espaciado de texto forzado; zoom 200 % aproximado sin desbordamiento. **NO VERIFICABLE**: teclado real, foco visible en uso, lector de pantalla, High Contrast, trampa de foco del diálogo (sin entrada de teclado en el navegador disponible) |
| **NFR-03 SEO** | **PARCIAL** | Todo lo de US-10 salvo JSON-LD incompleto (`image`/`sameAs`) |
| **NFR-04 Seguridad** | **PARCIAL** | CSP con 10 hashes correctos y sin `unsafe-inline`; HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`; validación y rate limit en servidor (E10); 0 secretos en `dist/` y repo; `npm audit` con 12 hallazgos (QA-012). Cabeceras reales de Hostinger: **NO VERIFICABLE** |
| **NFR-05 Privacidad** | **CUMPLE (código)** | Sin cookies ni terceros (E8); solo `localStorage.theme`; logs con lista blanca (`api/_lib/log.ts`) y prueba "never receives personal data in log fields"; sin endpoints de lectura; retención 12 meses con purga (código + pruebas). Ejecución real de la purga: **NO VERIFICABLE** (sin Neon) |
| **NFR-06 Compatibilidad** | **PARCIAL** | Chromium 152: 9 rutas sin errores; 320/360/768/1024/1440 sin scroll horizontal. **NO VERIFICABLE**: Firefox, WebKit/Safari, iOS 16+, Android Chrome (sin Playwright instalado y sin aprobación para añadirlo) |
| **NFR-07 Mantenibilidad** | **CUMPLE** | Contenido tipado y validado en build (`content:check`); añadir un proyecto = crear archivo + registrar; `STRICT_CONTENT=1` falla con placeholders (E11); CI completo verde. Ensayo cronometrado de edición: **NO VERIFICABLE** |
| **NFR-08 Disponibilidad** | **NO VERIFICABLE** | Requiere despliegue (CDN, TTFB p95, monitor). El artefacto contiene 404 propio y `/api/health` (10 pruebas) |
| **NFR-09 Localización** | **CUMPLE** | `lang="es-CO"`, fechas con `Intl` `es-CO`, importes inexistentes |
| **NFR-10 Legal** | **NO VERIFICABLE** | Política y consentimiento versionado existen, pero responsable y canal están `[PENDIENTE]` (condición de release) |

---

## 5. Contrato del API (`03-contratos-api.md`)

Verificado con el handler real y los dobles de `api/_lib/testing.ts` (E10) y con las 57 pruebas de `api/contact.test.ts` / 10 de `api/health.test.ts` / 14 de `api/cron/maintenance.test.ts` / 21 de `shared/contract.limits.test.ts`.

| Aspecto | Resultado |
|---|---|
| Superficie y métodos | `POST`/`OPTIONS /api/contact`, `GET`/`HEAD /api/health`, `GET /api/cron/maintenance`, `405` con `Allow`, `404` para rutas bajo `/api/` ✔ |
| Códigos de error | `200`, `303`, `400`, `403`, `405`, `413`, `415`, `422`, `429`, `500`, `503` presentes y con `code` estable ✔ |
| Envoltura y `fields` | `{ ok, data }` / `{ ok:false, error:{code,message,requestId,fields?,retryAfterSeconds?} }` ✔ |
| Cabeceras | `X-Request-Id`, `Cache-Control: no-store`, `nosniff`, `Referrer-Policy: no-referrer`, `Vary: Origin`, `Retry-After`, `Allow`, CORS por lista blanca y nunca `*` ✔ |
| Honeypot / tiempo mínimo | Descarte silencioso `200` sin persistir ✔ (servidor). En cliente el honeypot está oculto con `display:none` → QA-003 |
| Rate limit | `429` con `Retry-After: 60` y `retryAfterSeconds` ✔ (IP y email, en BD) |
| Idempotencia | Servidor: `200 duplicate:true` con el mismo `submissionId` ✔. Cliente: **no reutiliza la clave** → QA-001 |
| Rama sin JS | `303` + `Location` y `422` HTML mínimo, sin PII ✔. El `action` del artefacto es relativa → QA-002 |
| Correo caído | `200`, fila persistida, `notification_error_code`, sin PII en logs ✔ |
| Timeouts | `maxDuration` 10 s y budgets internos ✔; **cliente sin `AbortController` a 10 s** → QA-001 |
| PII | `log.ts` con lista blanca + redacción de emails + prueba dedicada ✔ |

---

## 6. Accesibilidad (resumen por bloque de `05-accesibilidad.md`)

| Bloque | Resultado |
|---|---|
| §2 Estructura y landmarks (STR-01…09) | 1 `main`, 1 banner y 1 `footer`; todos los `<nav>` con `aria-label` (Principal, Navegación móvil, Navegación del pie, Migas de pan, Otros proyectos); 1 H1, sin saltos de jerarquía y `lang="es-CO"` en 10/10 documentos, incluidos el 404 y la página de gracias. Menú móvil `<dialog aria-label>` ✔. STR-06: la nav de escritorio aparece a 768 px, no a 1024 → O-05 |
| §3 Teclado y foco (KBD-01…12) | Reglas CSS de foco (`outline: 2px solid var(--focus-ring); offset 2px`) y skip link presentes; `disabled` no se usa en el botón (usa `aria-disabled`) ✔. **NO VERIFICABLE** ejecución con teclado (ver §7) |
| §4 Menú móvil (MENU-01…08) | Abre con `<button aria-expanded aria-controls>`, foco al primer control ("Cerrar"), `showModal()` inerte, scroll bloqueado y restaurado, foco devuelto al disparador; a ≥768 no se abre y no aparece en el árbol. Escape: nativo del `<dialog>`; **NO VERIFICABLE** por falta de entrada de teclado |
| §5 Contraste (CON-01…07) | Medición en navegador real elemento por elemento: **0 hallazgos** en claro y oscuro en `/`, `/proyectos/`, `/sobre-mi/`, `/servicios/`, `/contacto/`, `/privacidad/`, caso de estudio y `/contacto/gracias/`. Foco ≥3:1 según tokens. Error de campo: texto `--accent-text` (5,63:1 en oscuro) ✔. CON-05: el estado de error no añade icono ni borde 2 px → QA-019 |
| §6 Objetivos táctiles (TGT-01…05) | Campos 46 px de alto; botón de envío 44 px; checkbox 20×20 con etiqueta clicable de 46 px; enlaces de pie de 17 px con 8 px de separación (excepción de espaciado de 2.5.8). **AA cumplido**; quedan por debajo del objetivo de diseño de 44 px → QA-018 |
| §7 Formularios (FRM-01…13) | Etiquetas visibles, obligatoriedad nativa, `aria-describedby` con error, `aria-invalid` solo con error, foco al primer inválido, resumen `role="alert"`, valores conservados, consentimiento no preseleccionado, honeypot no enfocable. Faltan: `aria-required` (QA-014), `role="status"`/`aria-busy` en envío (QA-006), icono+borde de error (QA-019), ayuda asociada en correo y consentimiento (O-06) |
| §8 Imágenes (IMG-01…07) | No hay imágenes en el artefacto (retrato es placeholder) → IMG-01 no aplicable hoy; "Ver caso de estudio" repetido sin texto diferenciador → QA-017; aviso "(se abre en una pestaña nueva)" presente en el enlace de privacidad |
| §9 Adaptación (ADP-01…06) | Sin scroll horizontal a 320/360/768/1024/1440; con espaciado de texto forzado tampoco; zoom 200 % aproximado (zoom CSS) sin desbordamiento; orientación no se bloquea. `prefers-contrast` y zoom real del navegador: **NO VERIFICABLE** |
| §10 Movimiento (MOT-01…05) | `prefers-reduced-motion` con `animation/transition-duration: 0.01ms` y `scroll-behavior: auto`; sin animaciones de entrada ni carruseles. MOT-04 **incumplido**: el cambio de tema anima colores (QA-010) |
| §11 Tema (THM-01…06) | Preferencia del sistema por defecto, persistencia, sin recarga, sin mover foco, sin perder estado del formulario. Nombre accesible variable → O-03 |

---

## 7. Riesgos no cubiertos y qué falta para cerrarlos

| Vacío | Motivo | Qué se necesita |
|---|---|---|
| Pruebas con teclado (Tab/Shift+Tab, Escape, trampa de foco, foco visible real) | La herramienta de navegador no admite entrada de teclado en esta sesión; además, con la ventana sin foco del sistema, `element.matches(':focus')` es `false` aunque `document.activeElement` sea correcto (verificado) | Sesión con ventana enfocada y entrada de teclado, o Playwright instalado (requiere aprobación del `lead`) |
| Lectores de pantalla (NVDA, VoiceOver) | No disponibles en el entorno | Guion de `05-accesibilidad.md` §13.2 ejecutado por una persona |
| Lighthouse / Core Web Vitals p75 móvil 4G | `browser.lighthouse` falla con `Permission denied: edit` al escribir el informe (subagente sin permiso de escritura fuera de `docs/qa/`); sin throttling ni datos de campo | Ejecutar Lighthouse desde la sesión del `lead` o en CI, y anotar LCP/INP/CLS reales |
| INP / TBT real | No hay interacciones instrumentadas ni throttling | `web-vitals` en producción o Lighthouse con throttling |
| Firefox, WebKit/Safari, iOS y Android | `npm run ci` no incluye navegadores; Playwright no está en `devDependencies` | Matriz de 3 motores (Playwright) y prueba en dispositivo iOS/Android |
| Persistencia real, correo, purga y `/api/health` desplegado | Sin `DATABASE_URL` de Neon, `RESEND_API_KEY`, `VERCEL` ni dominio; `vercel dev` no está instalado | Release a staging con credenciales y `04-release.md` §7–§8 |
| Cabeceras reales de Hostinger, 301 de `/proyectos/x` → `/proyectos/x/`, CORS real | No hay despliegue | Smoke en staging/producción |
| FOUC visual | No se puede capturar el primer pintado | Captura/vídeo con tema oscuro forzado (procedimiento de `06-handoff-frontend.md` §7) |
| High Contrast / `forced-colors` / `prefers-contrast` | Sin emulación disponible | Prueba manual en Windows High Contrast |

---

## 8. Condiciones de release (no son defectos de código)

1. **Contenido definitivo**: 63 ocurrencias de `[PENDIENTE]` en los 10 documentos de `dist/` (propuesta de valor, ciudad, universidad, programa, semestre, plazos de servicio, responsable y canal de privacidad, enlaces profesionales, fotografía, resumen y cuerpo de los 2 proyectos, plazo de respuesta, PDF del CV). `STRICT_CONTENT=1` debe pasar.
2. **Retirar el bloque 9 del `.htaccess`** (`X-Robots-Tag: noindex, nofollow` global) cuando el contenido sea definitivo, tal como indica `docs/devops/04-release.md` §9.
3. **Configurar `VITE_API_BASE_URL` y `VITE_SITE_URL`/`SITE_DOMAIN` reales**: hoy el artefacto publica `https://example.com`, `api.example.com` en `connect-src`/`form-action` y `action="/api/contact"` (QA-002).
4. **Cuentas y secretos**: Neon, Resend, `CONTACT_TO_EMAIL`, `IP_HASH_PEPPER`, `ALLOWED_ORIGINS`, `CRON_SECRET`, SPF/DKIM/DMARC.
5. **Migración** `db/migrations/0001_init.sql` aplicada en Neon con `npm run migrate` (idempotente, crea `schema_migrations` y `contact_messages`/`contact_throttle`).
6. **Backup y rollback** según `04-release.md` §4 y §6; ensayo de restauración no ejecutado aquí.
7. **Reemplazar `/cv/sebastian-quintero-cv.pdf`** (hoy documento provisional de 1,3 KB).
8. **Actualizar `version` del `package.json`** (0.1.0 es la de desarrollo, según el checklist).

---

## 9. Decisiones y supuestos

1. **Commit de referencia `0cd6074`.** La rama avanzó 7 commits durante la revisión (algunos corrigieron hallazgos previos: 404 para rutas desconocidas, `policyVersion` en la rama sin JS, overflow de cabecera). Se re-ejecutó `npm run ci` y `npm run smoke` sobre `0cd6074` y todas las cifras corresponden a ese estado.
2. **El servidor de `:4173` ya existía** (PID 6132) y sirve `dist/` desde disco; el `serve:dist` que lancé falló con `EADDRINUSE`, lo cual no invalida las pruebas porque el artefacto es el mismo. Los pesos se midieron sobre `dist/` recién generado.
3. **`api/health → 200` en el smoke es un falso positivo**: en `:3000` corre un servicio de otro proyecto (`{"estado":"ok","servicio":"Farmanimal API"}`). Se registra como defecto del script (QA-013), no del API.
4. **"Contenido `[PENDIENTE]`" y "dominio/cuentas ausentes" se tratan como condición de release**, no como defecto, salvo cuando la ausencia de contenido oculta una carencia de código (p. ej. JSON-LD sin `image` o foto sin hueco con `alt`).
5. **Pruebas de formulario con API simulada**: para los estados 422/429/500/red/200 se sustituyó `window.fetch` en la página; se validó la lógica de UI, no el transporte. La rama sin JS se validó contra el handler real con dobles (E10).
6. **Mediciones de rendimiento en localhost** sin compresión ni throttling: se usan para CLS y para el peso del artefacto, no como sustituto de Core Web Vitals.
7. **El zoom 200 % se aproximó con `zoom` CSS** sobre un viewport de 1280 px; es indicativo de reflow, no una prueba de zoom del navegador.
8. **No se modificó** `src/`, `api/`, `shared/`, `scripts/`, `deploy/` ni documentación de otros roles. Los scripts auxiliares de auditoría se ejecutaron desde `docs/qa/` y se retiran al cerrar el informe.

---

## 10. Recomendación de regresión y despliegue

**Al corregir QA-001, QA-004…QA-009 (formulario), repetir como mínimo:**

1. `npm run ci` completo (los tests de contrato y de contenido deben seguir en verde).
2. `npm run smoke` contra el artefacto nuevo, **después** de corregir QA-013; validar además que `api/health` devuelve el cuerpo del contrato.
3. Formulario en navegador: envío vacío (resumen, foco, valores), `422` con `fields`, `429`, `500`, fallo de red, éxito (H1 conservado), doble envío y reintento con **la misma** clave. Medir el timeout a 10 s.
4. Envío sin JS contra el API de staging: `303` → `/contacto/gracias/` y `422` HTML.
5. Repetir la medición de contraste y de scroll horizontal a 320 px en las rutas tocadas.
6. Repetir la verificación de hashes CSP si cambia cualquier script inline.

**Al corregir QA-003 (honeypot) o QA-010 (tema):** probar el honeypot con un script que rellene todos los `input` del formulario (debe descartarse sin crear fila) y el cambio de tema en ambos sentidos midiendo el color de la nav en el instante siguiente al clic.

**Despliegue:** no publicar hasta que (a) no queden altos ni medios de este informe, (b) se cumplan las condiciones de release de §8 y (c) exista un ensayo de rollback documentado. Como el artefacto es estático y la API es independiente, el despliegue puede hacerse por partes: publicar `dist/` en Hostinger y desplegar `api/` en Vercel con `X-Request-Id` y `/api/health` verificados antes de retirar el `noindex`.
