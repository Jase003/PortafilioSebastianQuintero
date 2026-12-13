# 04 · Registro de decisiones de arquitectura (ADRs)

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.2 · **Fecha:** 2026-12-13
**Autor:** `arquitecto` · **Estado global:** propuesto — pendiente de validación por `lead` y `revisor`.
**Convención:** estado `propuesto` → `aceptado` (tras validación) → `reemplazado por ADR-xxx`.

> **Revisión 1.1 (2026-12-13).** Con la implementación cerrada, se añade **ADR-015** (presupuesto de JS) y se **enmiendan** ADR-002, ADR-005, ADR-006, ADR-007, ADR-008, ADR-010, ADR-011, ADR-013 y ADR-014 con una nota fechada. Las enmiendas **no cambian la decisión original**: registran cómo se materializó y corrigen afirmaciones que la implementación desmintió (peso de `zod`, `markdown-it`, `beasties`, `.htaccess`). No se reescribe el histórico.
>
> **Revisión 1.2 (2026-12-13).** Se añade **ADR-016** (Presentational and Container Components para las páginas de contenido) a petición del `lead` durante `feat/bento-glass-redesign`. No modifica ningún ADR anterior: no toca contratos de API, modelo de datos, CSP ni despliegue, y su presupuesto es de **no regresión** sobre las cifras medidas (CSS 6,6 KB gzip, JS 106,92 KB gzip, 235 pruebas), no un cambio de los presupuestos globales de ADR-014/ADR-015.

| ADR | Título | Estado |
|---|---|---|
| 001 | Frontend React + Vite + TypeScript + Tailwind compilado a estáticos | propuesto |
| 002 | Prerender por ruta (SSG) y 404 reales sobre hosting estático | propuesto |
| 003 | API Node.js serverless en Vercel frente a PHP/MySQL en Hostinger | propuesto |
| 004 | PostgreSQL serverless (Neon) frente a MySQL gestionado de Hostinger | propuesto |
| 005 | Despliegue en `public_html` con `.htaccess`, releases y rollback | propuesto |
| 006 | Antispam sin CAPTCHA (honeypot + tiempo + rate limit) | propuesto |
| 007 | Contrato compartido con Zod; OpenAPI como espejo documental | propuesto |
| 008 | Contenido tipado en `src/content` validado en build | propuesto |
| 009 | Accesibilidad WCAG 2.2 AA como requisito arquitectónico | propuesto |
| 010 | Gestión de secretos y configuración por entorno | propuesto |
| 011 | Correo transaccional por HTTP API (Resend) desacoplado del guardado | propuesto |
| 012 | Retención de 12 meses, minimización y purga automatizada | propuesto |
| 013 | Tema claro/oscuro sin FOUC con CSP estricta | propuesto |
| 014 | Imágenes y fuentes optimizadas en build con presupuesto cerrado | propuesto |
| 015 | Presupuesto de JS inicial de 110 KB gzip por ruta | propuesto |
| 016 | Presentational and Container Components para las páginas de contenido | propuesto |

---

### ADR-001 — Frontend React + Vite + TypeScript + Tailwind compilado a estáticos

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** el autor domina React y pide explícitamente React + Vite + TS + Tailwind. El sitio es de 7 rutas públicas, sin sesión, sin datos en tiempo real y con contenido que cambia pocas veces al año. El hosting destino sólo sirve archivos estáticos (restricción C-3) y el presupuesto es 0 (R-02).
**Decisión:** una aplicación React 19 + Vite 7 + TypeScript `strict` + Tailwind 4, compilada a un artefacto estático (`dist/`) que se publica en Hostinger. Sin servidor de aplicaciones, sin estado de servidor, sin framework meta.
**Alternativas consideradas:**
- *Next.js (SSR/ISR)*: descartado. Exige runtime Node; Hostinger no lo ofrece y añadir un proveedor de hosting para el frontend contradice la decisión de publicar estáticos.
- *Astro*: excelente para contenido, pero el stack está fijado por el autor; además no resuelve nada que el SSG con Vite no resuelva en 7 rutas.
- *SPA con CSR puro*: descartado por REQ-10 (HTML inicial sin metadatos).
- *HTML/CSS estático a mano*: descartado por R-05 (mantenibilidad y expectativa del autor) y por el coste de mantener componentes a mano.
**Consecuencias:**
- Positivas: coste 0, hosting portable, build reproducible, sin superficie de servidor, caché trivial.
- Negativas: cualquier contenido nuevo requiere build + release (aceptado: < 30 min, NFR-07); no hay personalización por usuario; el SEO depende del prerender (ADR-002).
- Riesgo: el autor debe poder ejecutar `npm run build` o usar CI.
**Requisitos relacionados:** REQ-01…REQ-12, NFR-01, NFR-03, NFR-07, R-02, R-05, C-1, C-3, D-11.

---

### ADR-002 — Prerender por ruta (SSG) y 404 reales sobre hosting estático

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** con Vite/SPA el HTML inicial es un `<div id="root">` vacío: sin `title`, sin `description`, sin contenido, sin Open Graph. REQ-10/NFR-03 son `Must` y US-10 exige metadatos únicos, canonical, sitemap, JSON-LD y **404 con estado HTTP 404**. El hosting estático no ejecuta React en el servidor.
**Decisión:**
1. Generar **un HTML estático por ruta pública en build** con `vite-react-ssg` (React Router data router + head management), `dirStyle: 'nested'` → `/proyectos/<slug>/index.html`.
2. Los metadatos son una **función pura** `buildHeadTags(meta: RouteMeta)` en `src/lib/seo.ts`, usada en build (inyección en el HTML) y en cliente (actualización de `document.head` al navegar). Una sola fuente, cero divergencia.
3. URLs canónicas **con barra final** salvo `/`; los enlaces internos la incluyen para evitar redirecciones.
4. **No hay SPA fallback.** Todo lo que no existe devuelve `404.html` con `ErrorDocument 404` (ADR-005). No se usa `RewriteRule . /index.html`.
5. El manifiesto `src/routes.tsx` es la única lista de rutas; `sitemap.xml` y `verify:build` se derivan de él.
**Alternativas consideradas:**
- *`vite-plugin-prerender`*: depende de Puppeteer/Chromium en CI (pesado, frágil) y no hidrata con React Router.
- *`vite-plugin-ssr`*: potente pero sobredimensionado para 7 rutas sin SSR real.
- *Next.js `output: export`*: cumpliría, pero contradice ADR-001 y añade framework no solicitado.
- *Prerender propio con `react-dom/server`*: **plan B** elegida si `vite-react-ssg` no soporta Vite 7/React 19. Consiste en un `scripts/prerender.ts` que recorre el manifiesto, renderiza con `renderToStaticMarkup`, inyecta HTML y head en una plantilla y el cliente hidrata con `hydrateRoot`. El contrato de salida (un HTML por ruta, mismo head) no cambia.
- *SPA + `<meta>` inyectados por JS*: descartado, los rastreadores sociales no ejecutan JS.
**Consecuencias:**
- Positivas: HTML completo sin JS (US-01), LCP sin esperar hidratación, SEO y OG reales, 404 correctos, cero SSR en runtime.
- Negativas: build más lento (~segundos), obligación de mantener el manifiesto de rutas a mano, la navegación cliente sigue necesitando el bundle.
- Riesgo RT-02 (dependencia nueva) mitigado con el plan B y un spike en el hito H1.
**Requisitos relacionados:** REQ-10, REQ-11, NFR-01, NFR-03, US-01, US-04, US-10, US-11.

> **Enmienda (2026-12-13).** `vite-react-ssg` 0.9.x funciona con Vite 7 y React 19: el plan B no fue necesario. Consecuencia medida: el **runtime de hidratación del SSG viaja en el chunk compartido** y forma parte de los 95,5 KB gzip de `vendor-react` (junto con React 19, `react-dom` y `react-router`). Es el coste real de tener HTML con contenido y navegación cliente; no es separable sin renunciar al prerender o a React (ver ADR-015). La decisión de SSG se mantiene intacta.

---

### ADR-003 — API Node.js serverless en Vercel frente a PHP/MySQL en Hostinger

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** REQ-07 y D-07 exigen backend propio con persistencia. La restricción de proyecto fija **Node.js**. El hosting elegido es compartido: sirve estáticos, `.htaccess` y PHP/MySQL, pero **no** mantiene un proceso Node de larga duración. Presupuesto 0 (R-02) y tráfico bajo (S-09, ≤ 100 contactos/mes).
**Decisión:** implementar el API en **Node.js 22 como funciones serverless en Vercel (plan Hobby)**, con handlers web-standard `(req: Request) => Promise<Response>` exportados desde `api/*.ts`, sin framework HTTP. El frontend en Hostinger lo consume en `https://api.[DOMINIO]`.
**Alternativas consideradas:**

| Alternativa | Ventajas | Por qué no (ahora) |
|---|---|---|
| **PHP 8 + MySQL en el mismo hosting** | Mismo origen (sin CORS), sin cold start, sin proveedor extra, MySQL local sin exposición, cron del panel | Contradice la restricción explícita de Node.js (C-2); dos lenguajes que mantener para el autor; menor familiaridad. **Se conserva como plan B** y el contrato (`03-contratos-api.md`) está escrito para ser implementable sin cambios |
| **Servicio de formularios externo** (Formspree, Netlify Forms) | Cero backend | Contradice D-07 (persistencia y retención propias) y limita NFR-05 |
| **Cloudflare Workers + D1** | 100k req/día, sin cold start, permite uso comercial | Runtime JS con `nodejs_compat`, no Node.js puro (C-2); D1 con SQL propio. **Migración de bajo coste** por los handlers web-standard |
| **VPS gratuito (Render/Fly free)** | Node persistente | Suspensión por inactividad y cold start peor; complejidad operativa innecesaria |
| **Netlify Functions** | Equivalente funcional a Vercel | Sin ventaja diferencial; Vercel ya es familiar en el ecosistema React |

**Consecuencias:**
- Positivas: se cumple Node.js; coste 0; despliegue por `git push`; secretos en panel; TLS y dominio propios; handlers testeables sin SDK (portables).
- Negativas: segundo proveedor; CORS y preflight; cold start (p95 ~1,5 s, RT-01); límites de la capa gratuita; `Hobby` no admite uso comercial (RT-03).
- Mitigaciones: bundle mínimo, driver HTTP de BD, timeout de cliente con reintento idempotente, monitor de salud, y portabilidad real del handler.
- El plan B (PHP/MySQL) está documentado en `02-modelo-datos.md` §4.3 y en este ADR: mismo contrato, mismo modelo lógico.
**Requisitos relacionados:** REQ-07, REQ-12, NFR-04, NFR-05, NFR-08, D-07, DEP-04, S-04, S-07, RG-03, C-2, C-3, C-4.

---

### ADR-004 — PostgreSQL serverless (Neon) frente a MySQL gestionado de Hostinger

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** el API corre fuera de Hostinger (ADR-003). La base de datos debe ser gratuita, con TLS, sin acceso público y alcanzable desde funciones serverless. Hostinger ofrece MySQL en el mismo plan; Neon ofrece PostgreSQL con capa gratuita y driver HTTP.
**Decisión:** **PostgreSQL gestionado en Neon (capa gratuita)** con el driver HTTP `@neondatabase/serverless`, una sola conexión lógica por invocación y transacciones cortas.
**Alternativas consideradas:**
- *MySQL de Hostinger con acceso remoto*: Hostinger permite habilitar acceso remoto por IP. Las funciones serverless **no tienen IP de salida estable**, así que habría que abrir la base de datos a rangos amplios o a `0.0.0.0/0`, lo que viola NFR-05 ("base de datos sin acceso público") y NFR-04. Requeriría un proxy PHP intermedio (más superficie, más latencia, más piezas). **Descartado.**
- *MySQL/TiDB serverless (PlanetScale/TiDB Cloud gratuitos)*: válidos, pero con menos capa gratuita o pausa de clústeres; Neon es la opción con driver HTTP más madura para serverless.
- *Supabase (Postgres)*: pausa proyectos inactivos tras días; riesgo de indisponibilidad para un sitio de tráfico bajo intermitente.
- *SQLite/Turso*: viable y latencia baja; el modelo SQL y la migración son más simples en Postgres y la curva para el autor es menor.
- *Sin base de datos (sólo correo)*: contradice D-07 y US-07 ("el mensaje queda persistido").
**Consecuencias:**
- Positivas: SQL estándar, `CHECK`/índices parciales, `timestamptz`, TLS, sin exposición pública, capa gratuita suficiente (< 100 filas/mes).
- Negativas: *autosuspend* tras inactividad (100–300 ms extra, RT-04); ventana de restauración corta (sin backups de largo plazo) → `pg_dump` mensual manual documentado; un proveedor más.
- La base de datos **no** es accesible desde el navegador: sólo el API la usa.
- Si se activa el plan B PHP/MySQL, el mapeo de tipos está en `02-modelo-datos.md` §4.3.
**Requisitos relacionados:** REQ-07, NFR-04, NFR-05, D-07, DEP-04, RG-03, RG-09, P-06.

---

### ADR-005 — Despliegue en `public_html` con `.htaccess`, releases y rollback

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** Hostinger sirve `public_html` con Apache/LiteSpeed. Los requisitos exigen 404 reales, HTTPS con HSTS, cabeceras de seguridad y actualización sin downtime ni pérdida de contenido. No hay pipeline de infraestructura propio ni presupuesto.
**Decisión:**
1. El artefacto es el **contenido completo de `dist/`**, incluido `.htaccess` (generado/versionado en el repositorio).
2. `.htaccess` mínimo y explícito:
   - **Sin rewrite catch-all**: `DirectoryIndex index.html`, `Options -MultiViews`, `ErrorDocument 404 /404.html`. Un directorio con `index.html` sirve la ruta; lo demás es 404 real.
   - Redirección 301 a HTTPS y a un único host canónico (sin `www` o con `www`, una sola dirección).
   - Cabeceras: HSTS (tras verificar TLS, sin `preload`), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, CSP con `script-src 'self'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self' https://api.[DOMINIO]`, `connect-src 'self' https://api.[DOMINIO]`.
   - Caché: `immutable` para activos con hash; `max-age=0, must-revalidate` para HTML/XML/TXT; `X-Robots-Tag: noindex` en `/cv/*.pdf`.
3. Releases numeradas: copia de seguridad de la versión anterior + publicación del artefacto + purga de caché + smoke test (200 en `/`, 404 real en ruta inexistente, CSS/JS con hash presentes, `sitemap.xml` válido).
4. Rollback: restaurar la release anterior (≤ 5 min), documentado y ensayado antes del lanzamiento.
**Alternativas consideradas:**
- *Netlify/Vercel/Cloudflare Pages para el frontend*: más simple, pero el hosting ya está contratado y el requisito de despliegue es Hostinger; además se perdería el control del `.htaccess` que QA verifica.
- *SPA fallback con `RewriteRule . /index.html`*: descartado porque devolvería 200 en rutas inexistentes (soft 404), incumpliendo US-04/US-10.
- *SSG con hash de rutas (`/proyectos/<slug>.html`)*: URLs menos limpias y enlaces rotos al compartir sin extensión.
**Consecuencias:**
- Positivas: 404 correctos, URLs limpias con barra final, control total de cabeceras, coste 0, portabilidad del artefacto.
- Negativas: release manual o CI con FTPS (sin atomicidad perfecta); el HTML depende de la caché del servidor (mitigado con `must-revalidate`); el 301 de barra final añade un salto si algún enlace omite la barra.
- Verificación de QA: `curl -sI https://[DOMINIO]/ruta-inexistente` → `404`; `curl -sI https://[DOMINIO]/proyectos/<slug>` → `301` a `.../<slug>/`; `curl -s https://[DOMINIO]/ -H 'Accept-Encoding: identity'` contiene H1 y metadatos sin JS.
**Requisitos relacionados:** REQ-10, REQ-11, NFR-03, NFR-04, NFR-08, US-04, US-10, US-11, DEP-03.

> **Enmienda (2026-12-13).** El `.htaccess` versionado en `deploy/` es una **plantilla** y no se publica tal cual: `scripts/postbuild.ts` (lifecycle de `npm run build`) resuelve `[DOMINIO]` desde `SITE_DOMAIN` o el host de `VITE_SITE_URL`, **calcula e inyecta los hashes SHA-256** de los scripts inline del SSG en `script-src`, escribe `dist/.htaccess`, genera `dist/404.html` desde `404/index.html` y crea `version.json`. El build **falla** si quedan marcadores `[DOMINIO]` o si no hay hashes. `scripts/release-htaccess.mjs` quedó **obsoleto** (copiaría la plantilla sin hashes ni dominio) y **no** es un paso del release. `verify:build` comprueba que `script-src` no contiene `unsafe-inline` y que cada script inline tiene su hash.

---

### ADR-006 — Antispam sin CAPTCHA (honeypot + tiempo + rate limit)

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** RG-04 (spam) y P-04. El tráfico esperado es bajo; un CAPTCHA añade fricción, dependencia de terceros y posiblemente cookies, lo que choca con NFR-02 (accesibilidad), NFR-05 (privacidad) y D-04 (sin rastreadores).
**Decisión:** defensa en capas, sin CAPTCHA:
1. **Honeypot** `website` (oculto, `aria-hidden`, `tabindex=-1`, `autocomplete=off`): si llega relleno, se descarta en silencio con `200` y no se persiste.
2. **Tiempo mínimo** `formElapsedMs < 2500`: descarte silencioso.
3. **Rate limit** por hash de IP (5/10 min, 60 s mínimo entre envíos) y por email (3/h), persistido en `contact_throttle` (las funciones no comparten memoria).
4. **Validación estricta** en servidor (límites exactos, sin campos extra, cuerpo ≤ 16 KB).
5. **Idempotencia** para que un doble clic no genere dos mensajes.
**Alternativas consideradas:**
- *reCAPTCHA v3*: scripts de terceros, cookies, dependencia de Google, falso positivo invisible, difícil de testear. Descartado.
- *hCaptcha/Turnstile*: menos intrusivo que reCAPTCHA y sin cookies (Turnstile), pero añade terceros y JS obligatorio. **Se reserva como escalado** si aparecen más de ~5 spam/semana sostenidos.
- *Sólo honeypot*: insuficiente frente a bots que leen el DOM.
- *Filtro de palabras clave*: frágil y con falsos positivos en un formulario profesional.
- *Verificación de email (doble opt-in)*: rompe la promesa de "confirmación inmediata" y añade complejidad.
**Consecuencias:**
- Positivas: cero fricción, cero terceros, accesible, testeable, coste 0.
- Negativas: un humano con gestor de contraseñas podría rellenar `website` (mitigado con `autocomplete=off` y nombre no semántico para autofill); requiere revisión manual periódica del buzón; el rate limit puede afectar a un usuario legítimo insistente (mensaje claro con tiempo de espera).
- Observabilidad: se registra un contador de descartes (sin PII) para decidir si escalar a Turnstile.
**Requisitos relacionados:** REQ-07, NFR-04, NFR-05, US-07, P-04, RG-04.

> **Enmienda (2026-12-13).** La IP del visitante se resuelve con una precedencia fija: `X-Real-IP` → **primer valor válido** de `X-Forwarded-For` → `X-Vercel-Forwarded-For` → `CF-Connecting-IP` → `unknown`, validando cada candidato con `net.isIP`; un valor malformado se descarta en lugar de convertirse en la clave del bucket (`03-contratos-api.md` §3.4). Se añade un cuarto bucket, **`health:ip:<hmac32>` con 60 comprobaciones/min**, separado de los del formulario para que un monitor nunca consuma la cuota de un visitante ni al contrario; responde `429` con `Retry-After` y **fail-open** si el contador falla (un contador caído no debe ocultar una base caída). Los límites del formulario (5/10 min por IP, 60 s de intervalo, 3/h por email) no cambian.

---

### ADR-007 — Contrato compartido con Zod; OpenAPI como espejo documental

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** frontend, backend, QA y DevOps deben implementar el mismo contrato sin deriva. Con un solo formulario, generar clientes desde OpenAPI o mantener dos definiciones es coste sin retorno.
**Decisión:**
1. `shared/contact-contract.ts` es la **fuente de verdad ejecutable**: esquema Zod, límites, enums y catálogo de códigos de error.
2. `shared/api-types.ts` define las envolturas `ApiSuccess`/`ApiFailure` y los tipos de respuesta.
3. `03-contratos-api.md` contiene el **espejo documental OpenAPI 3.1**, legible por QA y por el revisor, con ejemplos.
4. No se generan SDKs ni clientes; el frontend escribe un `contact-client.ts` tipado de ~40 líneas.
5. Un test de instantáneas (`contract.limits.test.ts`) congela límites y códigos: cualquier cambio obliga a actualizar el documento en el mismo commit.
**Alternativas consideradas:**
- *OpenAPI primero + codegen*: burocracia y dependencia de generadores para 1 endpoint.
- *Sin contrato compartido (tipos duplicados)*: fue la causa de desincronización clásica; descartado.
- *tRPC/gRPC*: acoplamiento y sobreingeniería para un `POST` público.
**Consecuencias:**
- Positivas: una sola definición, validación idéntica en cliente y servidor, errores tipados, QA deriva casos límite de las constantes.
- Negativas: el documento puede quedar atrás si se ignora el test de instantáneas (mitigado en CI); Zod añade ~12 KB gzip **sólo al bundle del API** (aceptable dentro del presupuesto).
- Regla: cambiar el contrato exige modificar `shared`, `03-contratos-api.md` y el test en el mismo cambio.
**Requisitos relacionados:** REQ-07, REQ-11, NFR-04, US-07, US-11.

> **Enmienda (2026-12-13).** La frase de 1.0 sobre "~12 KB gzip al bundle del cliente" **no aplica**: el contrato se partió en dos archivos. `shared/contact-constants.ts` (límites, patrones, códigos y mensajes, sin dependencias) es lo único que importa el navegador; `shared/contact-contract.ts` (esquemas Zod) se usa en build y en el API y **no entra en el bundle inicial**. La autoridad y la regla de actualización conjunta se mantienen; el test de instantáneas cubre ambos archivos.

---

### ADR-008 — Contenido tipado en `src/content` validado en build

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** NFR-07/OB-04 exigen que el autor añada o edite un proyecto en < 30 minutos sin tocar lógica. RG-06 (desactualización) y RG-08 (incoherencia CV/sitio) son riesgos altos. Un CMS está fuera de alcance (REQ-18).
**Decisión:**
1. Contenido en módulos TypeScript (`src/content/**`) tipados y validados con Zod en build: `Profile`, `Project`, `Service`, `RouteMeta`, `PrivacyPolicy`.
2. Un archivo por proyecto (`projects/<slug>.ts`) + una línea en `projects/index.ts`.
3. Prosa larga en campos `Prose` renderizados **sin HTML crudo** (ver enmienda del 2026-12-13: `markdown-it` se retiró y la prosa se muestra como texto con saltos de línea preservados).
4. `npm run content:check` valida: longitudes SEO (≤ 60/≤ 160), unicidad de títulos/descripciones/slugs, enums, URLs `https`, enlaces no vacíos ni `"#"`, y detecta `[PENDIENTE]`.
5. En release (`STRICT_CONTENT=1`) el build **falla** si queda `[PENDIENTE]` o contenido ficticio detectable (campos obligatorios vacíos).
**Alternativas consideradas:**
- *Markdown + frontmatter*: cómodo para prosa, pero el tipado es débil y las secciones del caso de estudio se validan mal.
- *YAML/JSON*: sin tipos reales ni autocompletado en el editor del autor.
- *Headless CMS*: coste, dependencia y complejidad; descartado por D-11/REQ-18.
- *Contenido embebido en componentes*: viola NFR-07 explícitamente.
**Consecuencias:**
- Positivas: errores en build y no en producción; autocompletado en el editor; una sola fuente para perfil, CV y JSON-LD (RG-08); añadir proyecto no requiere lógica.
- Negativas: el autor debe escribir TS (declaró soltura con React); cada cambio de contenido requiere build + release. (Sin `markdown-it`, el peso de prosa ya no existe; ver enmienda.)
- La fase 2 (blog) reutiliza el patrón con un `Post` tipado, sin rediseño.
**Requisitos relacionados:** REQ-03, REQ-04, REQ-05, REQ-06, NFR-07, OB-02, OB-04, RG-06, RG-08, D-11.

> **Enmienda (2026-12-13).** `markdown-it` **se retiró**: no había ninguna importación en `src/` y la prosa de los casos de estudio se renderiza como texto con saltos de línea preservados (`whitespace-pre-line`), escapada por React. La afirmación de 1.0 sobre "~14 KB gzip a las rutas de prosa" queda sin efecto. Si el autor escribe Markdown, hoy se verá literal: la decisión vigente es **texto plano**; recuperar el render es una decisión nueva (dependencia de la ruta de prosa, `html: false`, medida contra el presupuesto de ADR-015) y no una deuda implícita.

---

### ADR-009 — Accesibilidad WCAG 2.2 AA como requisito arquitectónico

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** NFR-02 es vinculante y el sitio es la prueba del oficio (OB-03). La accesibilidad se pierde cuando se trata como revisión final; debe estar en las decisiones de estructura.
**Decisión:** patrones obligatorios, no recomendaciones:
1. **Estructura:** un `<main id="contenido">`, `<header>`, `<footer>`, `<nav aria-label="Principal">`; skip link como primer elemento enfocable; un único `h1` por página y jerarquía sin saltos.
2. **Navegación:** al cambiar de ruta, foco al `h1` (`tabindex="-1"`) y `document.title` actualizado; menú móvil con foco atrapado, `Escape` para cerrar y retorno de foco al botón.
3. **Formulario:** `<label>` real por campo, `aria-required`, `aria-invalid`, `aria-describedby` a ayuda + error, resumen de errores con `role="alert"` y enlaces a los campos, región de estado `role="status"` para éxito, sin depender del color.
4. **Tema:** contraste ≥ 4,5:1 (texto) y ≥ 3:1 (interfaz) en ambos temas; `:focus-visible` con contorno de 2 px y offset; `prefers-reduced-motion` respetado; zoom 200 % y reflow a 320 px sin scroll horizontal.
5. **Objetivos táctiles** ≥ 24×24 px (SC 2.5.8); sin componentes personalizados cuando exista un elemento nativo.
6. **Gates:** axe en componentes (Vitest+jsdom), Lighthouse CI accesibilidad 100 en las 6 rutas + `/privacidad`, checklist manual de teclado y lector de pantalla por release.
**Alternativas consideradas:**
- *Revisión final de accesibilidad*: descartada; encuentra problemas estructurales cuando ya es caro corregirlos.
- *Librería de componentes accesibles (Radix/Headless UI)*: válida, pero añade dependencia; con elementos nativos y pocos patrones, no es necesaria (YAGNI). Si `diseno` requiere combobox/menús complejos, se reevalúa.
**Consecuencias:**
- Positivas: cumplimiento verificable, mejor INP (menos JS de UI), HTML semántico que también mejora SEO.
- Negativas: restricciones explícitas al diseño (contraste, tamaños, foco) y más pruebas manuales por release.
**Requisitos relacionados:** REQ-09, REQ-11, NFR-02, US-02, US-07, US-09, US-11, R-08.

---

### ADR-010 — Gestión de secretos y configuración por entorno

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** el API necesita credenciales de base de datos, correo y pepper; el frontend necesita la URL del API. AGENTS.md prohíbe secretos en el repositorio y NFR-04 lo exige. El autor es único operador.
**Decisión:**
1. **Nunca** secretos en el repositorio, documentos, ejemplos ni logs. Los documentos usan `[SECRETO]` y `[DOMINIO]`.
2. `.env.example` versionado sólo con **nombres** y placeholders; `.env*` reales en `.gitignore`.
3. Producción: variables en el **panel de Vercel** (API) y en el build de CI (sólo variables públicas `VITE_*`).
4. Prohibido el prefijo `VITE_` para cualquier valor sensible: Vite lo incrusta en el bundle. `verify:build` escanea `dist/` buscando patrones de clave.
5. Rotación documentada: cambiar `DATABASE_URL`, `RESEND_API_KEY`, `IP_HASH_PEPPER` o `CRON_SECRET` en el panel y redesplegar; rotar el pepper invalida throttles activos (efecto aceptado, 1 h).
6. Acceso: mínimo privilegio (el usuario de BD sólo necesita `SELECT/INSERT/UPDATE/DELETE` sobre 2 tablas); MFA en Vercel, Neon, Resend, GitHub y Hostinger.
**Alternativas consideradas:**
- *Gestor de secretos dedicado (Vault, AWS SM)*: coste y complejidad desproporcionados para una persona y 6 secretos.
- *Secretos en GitHub Actions para el frontend*: sólo tiene sentido para lo público; los secretos reales no pasan por el build del frontend.
- *`.env` en el servidor de Hostinger*: no hay proceso Node que los lea; irrelevante.
**Consecuencias:**
- Positivas: superficie mínima, rotación simple, sin secretos en el historial de Git.
- Negativas: dependencia del panel del proveedor; riesgo de configurar un entorno y olvidar otro (mitigado con `/api/health` y checklist de release).
**Requisitos relacionados:** NFR-04, NFR-05, REQ-07, DEP-06, AGENTS.md (regla 6).

> **Enmienda (2026-12-13).** La configuración se centraliza en `api/_lib/config.ts`, único módulo que lee `process.env`; los errores listan **nombres**, nunca valores.
> - **Obligatorias:** `DATABASE_URL`, `IP_HASH_PEPPER`, `ALLOWED_ORIGINS` (si falta alguna, `ConfigError` → `503`, sin `500`).
> - **`POLICY_VERSION` (nueva, opcional):** si está definida debe cumplir `YYYY-MM-DD` y pasa a ser la **autoridad** de la versión aceptada (discrepancia → `422 policyVersion`). Un valor malformado **impide el arranque** en lugar de desactivar el control en silencio: es un control de privacidad y un error de dedo debe verse en `/api/health`. Sin la variable, se mantiene el comportamiento de 1.0 (sólo formato).
> - **`APP_VERSION`:** opcional; `0.0.0` si falta. Se reporta en `/api/health`.
> - **`SITE_DOMAIN` (build, no runtime):** host con el que `postbuild` resuelve `[DOMINIO]`; si falta, se deriva de `VITE_SITE_URL`.
> - Las variables de correo (`RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL`) siguen siendo opcionales: su ausencia **degrada** el servicio, no lo tumba (ADR-011).

---

### ADR-011 — Correo transaccional por HTTP API (Resend) desacoplado del guardado

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** US-07 exige notificación al autor **y** que un fallo de correo no pierda el mensaje. El envío SMTP desde funciones serverless es frágil (puertos, bloqueos, latencia) y el correo del hosting tiene límites y reputación pobre para envíos automatizados (DEP-06, S-07).
**Decisión:**
1. Notificación por **HTTP API de Resend** (capa gratuita), remitente `[CONTACT_FROM_EMAIL]` con dominio verificado (SPF, DKIM, DMARC en el DNS de Hostinger).
2. **El correo es un efecto posterior al `COMMIT`.** El mensaje se guarda primero; la confirmación al visitante depende del guardado, no del correo.
3. Si el envío falla: `notified_at` queda `NULL`, `notification_error_code` guarda un código interno (sin PII) y el autor recibe el aviso por el monitor o lo detecta en su revisión. El cron diario reintenta hasta 5 veces.
4. El cuerpo del correo incluye nombre, email, motivo, servicio, mensaje y `submissionId`; usa `replyTo` con el email del visitante (responder directamente).
5. `EMAIL_DRIVER=log` en desarrollo: no envía, escribe el evento sin PII.
**Alternativas consideradas:**
- *SMTP con la cuenta del hosting*: puertos bloqueados o con latencia desde Vercel, sin métricas, cuota compartida; descartado como principal (plan B si el DNS no permite verificar dominio).
- *Brevo (300/día)*: alternativa equivalente; se adopta si Resend cambia su capa gratuita.
- *`mailto:` en el frontend*: descartado por D-07 (no hay persistencia ni antispam).
- *Servicio de formularios*: descartado en ADR-003.
**Consecuencias:**
- Positivas: fiabilidad de entrega, reintentos, trazabilidad por `submissionId`, sin pérdida de mensajes.
- Negativas: dependencia de un tercero y de la verificación de dominio (AS-03); riesgo de spam en dominio nuevo (RT-08) mitigado con SPF/DKIM/DMARC y contenido sobrio.
**Requisitos relacionados:** REQ-07, NFR-05, US-07, DEP-06, S-07, RG-03.

> **Enmienda (2026-12-13).** Se explicita el **arranque degradado**: si `EMAIL_DRIVER=resend` y falta la clave, el remitente o el destinatario, **no se llama al proveedor**. El mensaje ya está persistido, así que la respuesta al visitante sigue siendo `200`; la fila queda con `notified_at NULL` y `notification_error_code = email_not_configured`, y el cron reintenta hasta 5 veces (mientras falte configuración, el reintento vuelve a fallar con el mismo código). `/api/health` reporta `email: "missing"` y `status: "degraded"` sin revelar qué variable falta. `EMAIL_DRIVER=log` no entrega y también se reporta como `missing`. Un fallo de correo, en cualquier forma, **nunca** se convierte en `5xx` para el visitante.

---

### ADR-012 — Retención de 12 meses, minimización y purga automatizada

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** P-05, RG-09, NFR-05 y NFR-10 (Ley 1581 de 2012, Decreto 1377 de 2013). Los datos personales del formulario necesitan finalidad, plazo y borrado efectivo. Sin analítica (D-04) y sin panel (REQ-18), la operación debe ser simple y auditable.
**Decisión:**
1. **Retención de 12 meses** desde `created_at`; borrado **físico** por cron diario (`GET /api/cron/maintenance` protegido con `CRON_SECRET`).
2. Supresión a solicitud: `deleted_at` + borrado físico en ≤ 30 días (o inmediato, a criterio del autor).
3. **Minimización:** no se almacenan IP ni user-agent; la IP sólo existe como HMAC truncado en `contact_throttle` con vida de 24 h; sin cookies, sin rastreadores, sin terceros.
4. Los logs no contienen datos personales (lista blanca de campos).
5. Evidencia del consentimiento: `consent_at` (reloj del servidor) + `consent_version` (versión de la política aceptada).
6. La política de privacidad declara plazo, finalidad, base legal y derechos, con fecha de actualización visible (US-12).
**Alternativas consideradas:**
- *Retención de 6 meses*: riesgo de perder hilos abiertos; insuficiente para responder reclamaciones del año siguiente.
- *24 meses o indefinida*: excede la finalidad y agrava RG-09.
- *Anonimizar en vez de borrar*: una fila sin contenido no aporta valor; se descarta.
- *Borrado manual*: no es verificable ni sostenible por una sola persona.
**Consecuencias:**
- Positivas: plazo explícito y comprobable, riesgo legal reducido, operación automatizada sin intervención.
- Negativas: pérdida de historial a los 12 meses (aceptada y declarada); dependencia del cron (respaldo: `db:purge` manual documentado); sin backups largos en la capa gratuita (RT de pérdida asumido con `pg_dump` mensual opcional).
**Requisitos relacionados:** REQ-12, NFR-05, NFR-10, US-07, US-12, P-05, RG-09, DEP-07.

---

### ADR-013 — Tema claro/oscuro sin FOUC con CSP estricta

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** REQ-09/US-09 exigen respetar `prefers-color-scheme`, persistir la elección y **no parpadear** al cargar. A la vez, NFR-04 exige CSP; un script inline para fijar el tema obligaría a `'unsafe-inline'` o a mantener hashes.
**Decisión:**
1. Tokens del `README.md` como variables CSS en `:root` y `[data-theme="dark"]`, expuestos a Tailwind con `@theme`.
2. `public/theme-init.js` **externo y síncrono** en `<head>` (~0,4 KB): lee `localStorage` y `matchMedia('(prefers-color-scheme: dark)')`, fija `document.documentElement.dataset.theme` antes del primer pintado.
3. `<meta name="color-scheme" content="light dark">` para que el navegador pinte controles nativos correctamente.
4. CSP `script-src 'self'` sin `unsafe-inline` y sin hashes que mantener.
5. El conmutador es un `<button>` con `aria-pressed` y nombre accesible que anuncia estado y acción.
**Alternativas consideradas:**
- *Script inline con hash en CSP*: funciona, pero cada cambio exige recalcular el hash en `.htaccess` (fuente de fallos en release).
- *Sólo CSS con `prefers-color-scheme`*: no permite elección persistente (requisito).
- *Clase en el HTML generada en build según preferencia*: imposible, la preferencia es del cliente.
- *`next-themes` u similar*: dependencia innecesaria para 20 líneas.
**Consecuencias:**
- Positivas: sin parpadeo, CSP estricta, cero dependencias, cacheable con los activos.
- Negativas: una petición bloqueante de ~0,4 KB antes del render (mitigada por HTTP/2 y caché); si falla, el sitio queda en tema claro (degradación aceptable).
**Requisitos relacionados:** REQ-09, NFR-02, NFR-04, US-09, R-04, D-10.

> **Enmienda (2026-12-13).** `theme-init.js` sigue siendo externo y no aporta hashes. La CSP **sí** contiene hashes SHA-256 porque el SSG emite **3 scripts inline** (estado de hidratación y datos de ruta): `postbuild` los detecta, calcula sus hashes y los inyecta en `script-src`, y `verify:build` falla si falta alguno o si aparece `unsafe-inline`. `beasties` (critical CSS) está **desactivado** para que no haya `<style>` inline: `style-src 'self'` se cumple y no se necesitan hashes de estilo.

---

### ADR-014 — Imágenes y fuentes optimizadas en build con presupuesto cerrado

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** NFR-01 exige LCP < 2,5 s, CLS < 0,1, formatos modernos, `srcset` y fuentes con `font-display: swap` y subset latino. El MVP tiene retrato, portadas de 2–4 proyectos e imágenes Open Graph. Sin servidor de imágenes ni CDN de pago.
**Decisión:**
1. Originales en `public/img/`; `vite-imagetools` genera AVIF + WebP en anchos `[320, 640, 960, 1280]`, calidad 55–65, con `srcset`/`sizes` calculados por componente.
2. Dimensiones explícitas siempre (`width`/`height`) → CLS por imágenes = 0.
3. Hero/retrato con `fetchpriority="high"`; el resto `loading="lazy" decoding="async"`.
4. Open Graph: `public/og/*.jpg` 1200×630, ≤ 200 KB, generadas una vez y versionadas.
5. Fuentes **autohospedadas**, una familia variable, subset latino `woff2`, `preload` de un único archivo, `font-display: swap` y métricas de fallback (`size-adjust`) para CLS.
6. Gates en CI: JS inicial ≤ **110 KB gzip por ruta**, CSS ≤ 20 KB, fuentes ≤ 60 KB, peso del inicio ≤ 600 KB, imagen LCP ≤ 120 KB.
**Alternativas consideradas:**
- *CDN de imágenes (Cloudinary/Imgix)*: coste y terceros; innecesario con 6 imágenes.
- *Optimización manual por el autor*: no verificable y propensa a olvidos.
- *Google Fonts*: conexión adicional, implicaciones de privacidad y dependencia de terceros en la CSP.
- *Iconos como fuente de iconos*: añade peso; se usan SVG inline o sprite.
**Consecuencias:**
- Positivas: presupuesto medible y verificado en CI, sin dependencias de runtime, imágenes correctas por dispositivo.
- Negativas: build más lento (sharp) y binarios nativos en CI (precompilados); el autor no puede subir una imagen sin rebuild (aceptado: flujo de release).
**Requisitos relacionados:** NFR-01, NFR-03, REQ-10, US-10, OB-03.

> **Enmienda (2026-12-13).** El gate de JS se fija en **110 KB gzip por ruta** (ADR-015) tras medir 105,5 KB en el inicio. CSS ≤ 20 KB, fuentes ≤ 60 KB, peso total del inicio ≤ 600 KB e imagen LCP ≤ 120 KB **se mantienen**. La medición de JS gzip es hoy un paso del release (artefacto de `dist/assets`), no un gate automático de `verify:build`; automatizarlo es deuda opcional de `devops`.

---

### ADR-015 — Presupuesto de JS inicial de 110 KB gzip por ruta

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** ADR-014 y `01-stack.md` fijaban en la versión 1.0 un presupuesto de 95 KB gzip por ruta. La medición del build de producción (2026-12-13) da **105,5 KB** en el inicio: `vendor-react` **95,5 KB** (React 19 + `react-dom` + `react-router` + runtime de `vite-react-ssg`) + `app` **10,0 KB**. Las rutas restantes se cargan en su propio chunk (`ContactPage` 5,4 KB; resto ≤ 1,3 KB). Antes de aceptar el desvío se aplicaron dos reducciones reales: sacar `zod` del navegador (constantes en `shared/contact-constants.ts`) y retirar `markdown-it` (sin uso). Aun así, el 90 % del peso del inicio es el núcleo del framework elegido.
**Decisión:**
1. El presupuesto vinculante pasa a **≤ 110 KB gzip de JS inicial por ruta**, medido sobre el artefacto de producción. El inicio queda con **4,5 KB de margen** frente a los 105,5 KB medidos.
2. El resto de presupuestos no cambia: CSS ≤ 20 KB, fuentes ≤ 60 KB, inicio ≤ 600 KB, imagen LCP ≤ 120 KB (ADR-014), LCP/INP/CLS de NFR-01.
3. Se mide **por ruta y en la primera visita**, no como suma de todos los chunks.
4. Cualquier dependencia nueva que entre en el camino del inicio exige medición y, si compromete el margen, una ADR. **No se sube el número por conveniencia.**
5. La medición se registra en el release; automatizarla en CI queda como mejora de `devops`.
**Alternativas consideradas:**
- *SSR/Next.js o cualquier render en servidor para reducir el runtime de hidratación*: descartado por C-3 (Hostinger no ejecuta Node) y porque contradice ADR-001/ADR-003; movería el coste al servidor y añadiría un proveedor.
- *Preact + `preact/compat`*: reduciría el núcleo de forma apreciable, pero cambia el framework aprobado sin requisito que lo pida, arriesga compatibilidad con `vite-react-ssg`/`react-router` y exigiría un spike con medición real. **Se reserva** como opción de emergencia si un requisito futuro no cabe en 110 KB; no se adopta por una cifra.
- *Eliminar la hidratación o el router*: rompe la navegación cliente, los filtros de proyectos y el formulario con JS (US-02, US-03, US-07); el ahorro no compensa la pérdida funcional.
- *Subir el presupuesto a 120–150 KB "por si acaso"*: elimina la señal de alarma y no está justificado por ninguna medición.
- *Micro-optimizar el runtime del SSG (vendor splitting manual, `preact` selectivo, árbol podado)*: frágil, difícil de mantener y sin garantía de ahorro; se prefiere un presupuesto honesto.
**Consecuencias:**
- Positivas: presupuesto medible y realista; el margen queda explícito y defendible; se documenta el suelo del stack en lugar de fingir que se puede bajar sin coste.
- Negativas: menos holgura para funcionalidad futura en el inicio (RT-13); si el margen se agota, la conversación deja de ser "optimizar" y pasa a ser "cambiar de framework", que es una decisión de producto y arquitectura, no de implementación.
- Trazabilidad: QA y `revisor` comparan la medición de cada release contra 110 KB y contra la tabla de `01-stack.md` §10.1.1.
**Requisitos relacionados:** NFR-01, NFR-03, C-7, OB-03, ADR-001, ADR-002, ADR-014.

---

### ADR-016 — Presentational and Container Components para las páginas de contenido

**Estado:** propuesto · **Fecha:** 2026-12-13
**Contexto:** el MVP está implementado, medido y en verde: 9 rutas, 235 pruebas, JS inicial 106,92 KB gzip y CSS 6,6 KB gzip. `docs/requirements/07-arquitectura-componentes.md` §1.1 documenta cinco problemas (P1–P5) sobre el árbol actual; este ADR fija el **cómo** (nombres, ubicación, límites y refuerzo), que ese documento deja explícitamente al `arquitecto`. Cada página de ruta concentra hoy cuatro responsabilidades en un solo archivo: leer contenido (`@/content/**`), derivar datos (orden, filtros, `slug` → proyecto, anterior/siguiente, primer nombre), decidir documento (`Seo`, `JsonLd`, `noindex`) y construir todo el árbol JSX con sus cadenas de utilidades. Síntomas concretos:

| Síntoma (requisito) | Evidencia | Coste |
|---|---|---|
| P1 · Página = datos + estado + presentación | `ContactPage.tsx` 614 líneas (máquina de estados, 4 `useEffect`, 10 `useRef`, validación, envío y formulario); `HomePage.tsx` 222 (contenido + JSON-LD + 4 secciones); `ProjectDetailPage.tsx` 131; `ProjectsPage.tsx` 96; `AboutPage.tsx` 112; `ServicesPage.tsx` 109 | Ningún bloque es reutilizable ni testeable por sí mismo; para cambiar una tarjeta hay que leer la página entera |
| P2 · Cadenas de clases repetidas | H1 de página ×7; *eyebrow* ×10 en 9 archivos; clase de campo ×5 con `w-full` duplicado dentro de la misma cadena; mensaje de error ×6; superficie de tarjeta ×7 en 5 archivos; espaciado de sección ×4; píldora de disponibilidad ×2; enlace de CV ×2 | Cada ajuste visual se aplica N veces y alguna copia queda atrás: es la causa directa de la deriva (badges a `px-2.5`, `px-3` y `text-[11px]` para el mismo concepto) |
| P3 · CSS muerto o duplicado | `.glass-surface` con 4 bloques de *fallback* y override de impresión, **0 usos en TSX**; `input[aria-invalid]` declarado dos veces; reset de tokens de impresión repetido para `:root` y `[data-theme='dark']`; `.item-menu` con `padding: auto` (declaración inválida); `.lift { transition: all }` | Peso y complejidad sin beneficio; una regla muerta puede "resucitar" con un cambio futuro |
| P4 · Mapeos de presentación duplicados | `typeLabel` en `ProjectCard` ("Académico") y en `ProjectDetailPage` ("Proyecto académico"); etiquetas de campo junto al microcopy de error en `ContactPage` | Dos verdades para el mismo concepto; el refactor debe conservar ambas cadenas, no unificarlas |
| P5 · Red de seguridad acoplada a la página | `ContactPage.a11y.test.tsx` monta la página completa; `ProjectCard.test.tsx` prueba un componente que hoy importa el tipo `Project` y `formatYear`; no hay pruebas de hero, Bento ni tarjeta de servicio | Un refactor de presentación solo puede validarse "a ciegas" contra la página |

Requisitos que lo justifican: NFR-07 y OB-04 (editar contenido en < 30 min sin tocar lógica de componentes), RG-06 y RG-08, NFR-02, ADR-008 (contenido tipado), ADR-015 (presupuesto de JS), C-8, y los criterios AC-ARQ-01…AC-ARQ-17 de `07`.

**Precisión obligatoria:** este sitio **no hace fetching**. "Contenedor" aquí significa *resolver datos, metadatos y estado de una página y decidir qué se renderiza*, no cargar datos remotos. Por eso ningún contenedor introduce `useEffect` de carga ni estado de servidor.

**Decisión:** se adopta el patrón **Presentational and Container Components** con límites verificables por ruta.

1. **Contenedor = página con datos.** Un archivo `src/pages/<ruta>/<Ruta>PageContainer.tsx` por ruta, `export default`, exactamente **7**: `HomePageContainer`, `ProjectsPageContainer`, `ProjectDetailPageContainer`, `ServicesPageContainer`, `AboutPageContainer`, `ContactPageContainer`, `PrivacyPageContainer`. Es el **único** lugar del frontend que:
   - importa `@/content/**` como valor;
   - deriva datos (orden, filtros, `slug` → proyecto, anterior/siguiente, primer nombre, rutas de CTA);
   - lee la ruta (`useParams`, `useSearchParams`);
   - decide documento y SEO (`Seo`, `JsonLd`, `noindex`, canonical);
   - orquesta envío, validación, microcopy, refs, ids y `aria-*` del formulario.
   **No contiene un solo `className`**: su JSX solo compone un fragmento, `Seo`/`JsonLd` y componentes presentacionales (AC-ARQ-03).
   **Excepción declarada:** `/contacto/gracias/` y `404` **no se separan** (`Won't` en `07` §3.4/§3.7): no resuelven datos ni estado. Siguen siendo `ThanksPage.tsx` y `NotFoundPage.tsx`, pueden usar `Seo` y `@/content/site` para el título, no se les exige contenedor y **sí migran** sus botones a la primitiva `Button` (hoy usan `ButtonLink`, que se retira).
2. **Presentacional = `src/components/sections/**` y `src/components/ui/**`.** Recibe **props tipadas** y no conoce el origen de los datos. Prohibido: importar como valor `@/content/**`, `@/lib/contact-client`, `@/lib/contact-validation`, `@/lib/theme`, `@/lib/seo`, `@/components/seo/**`, `@/pages/**`, `@/layouts/**`, `api/**`, `db/**`; leer `import.meta.env`; y usar cualquier hook de React (AC-ARQ-02 y `08` §3.0.7: hidratación SSG idéntica en servidor y cliente). El **estado de UI vive en el contenedor** y baja como prop controlada (`value` + `onChange`): por eso `ProjectsFilterBar` no guarda el filtro. Se admiten `import type` de `@/content/**` y `@/lib/**` y helpers puros de formato (`@/lib/format`). `react-router-dom` sí está permitido (`<Link>`/`<NavLink>`), porque perder la navegación cliente sería peor que la dependencia.
   Dirección única de dependencias: **contenedor → `sections` → `ui`**. `ui` nunca importa `sections`.
3. **Primitivas de estilo con variantes cerradas.** Los contratos de props, los valores permitidos y las **cadenas canónicas** son los de `docs/design/08-optimizacion-estilos.md` §3.1–§3.6 y se copian literalmente; este ADR fija la ubicación, la dirección de dependencias y la regla de cierre. **Añadir una variante o un estado exige enmienda de este ADR y de `08`**, no una prop nueva ni un `className` de color o tipografía. Cada cadena de clase es un **literal estático** o un valor de `Record<Variante, string>`: prohibido construir nombres de utilidad por concatenación (Tailwind no las generaría — R-ARQ-04).
4. **No se crean contenedores por tarjeta ni por átomo.** `ProjectCard`, `ServiceCard` o `ContactForm` nunca leen contenido ni hacen `fetch`: reciben props. Si un bloque necesitara datos propios, deja de ser presentacional y sube al contenedor de su ruta.
5. **Contrato de rutas intacto.** `src/routes.tsx` conserva rutas, orden y `lazy()`; solo cambian las rutas de import. El inicio sigue siendo **eager** (`entry`) para no alterar el LCP ni el code-splitting (ADR-015). URLs, HTML generado, metadatos, contrato de API, modelo de datos, CSP y despliegue **no se tocan**.
6. **Shell y layout fuera de alcance.** `src/components/layout/**` se monta una vez en `RootLayout` y puede importar `@/content/site` y `@/content/profile`: es la única excepción declarada y no se propaga a `sections`/`ui`. Separar `Header` en contenedor de layout + nav es `Should` en `07` §3.4 y **no** forma parte del mínimo.
7. **Sin dependencias nuevas y sin estado global.** Nada de `redux`/`zustand`, contexto de datos, ni librerías de composición: un contenedor por ruta y props.
8. **Precondición de arranque:** el `lead` resuelve antes el WIP local del autor (`R-ARQ-05`: `HomePage.tsx`, `ProjectCard.tsx`, `base.css`, `content/profile.ts`, `content/projects/proyecto-academico-2.ts`). Sin eso no se toca ninguno de esos archivos.

**Primitivas (una cadena de clase vive en exactamente un archivo):**

| Archivo | Exporta | Contrato vinculante | Sustituye a |
|---|---|---|---|
| `ui/ButtonLink.tsx` | `ButtonLink` (navega: `<a>`/`<Link>`) y `Button` (ejecuta: `<button>`) | `08` §3.1: `variant: primary \| secondary \| secondary-toolbar \| quiet \| quiet-underline`; `size: sm \| md \| lg`; `arrow`, `external`, `download`, `blocked`, `loading` | `ButtonLink` actual, los 3 botones secundarios inline y el enlace de CV (`quiet-underline`) |
| `ui/Card.tsx` | `Card` | `08` §3.2: props ortogonales `as`, `padding`, `tone`, `radius`, `lift`, `accent`, `clip`, `elevated`, `height`; el `Card` no es clicable | las 16 apariciones de superficie de tarjeta/panel/alerta/CTA |
| `ui/Pill.tsx` | `Pill` | `08` §3.3: `tone: neutral \| accent \| status`; `size: xs \| sm \| md`; `surface`, `mono`, `dot`, `as` | tecnologías, "Destacado" y disponibilidad (con sus divergencias preservadas) |
| `ui/Section.tsx` | `Section` | `08` §3.4: `as: section \| div`; `labelledBy`; `spacing: section \| page \| roomy`; `container` | `Container` + `<section aria-labelledby>` de todas las páginas |
| `ui/SectionHeader.tsx` | `SectionHeader` | `08` §3.5: `eyebrow`, `title`, `as: h1 \| h2 \| h3`, `id`, `lead`, `level: page \| section \| compact`, `action` | `PageTitle` (×7), `Eyebrow` (×10) y el bloque título + entradilla + acción (×36) |
| `ui/Field.tsx` | `Field` | `08` §3.6: `name`, `label`, `required`, `type`, `hint`, `error`, `size`, `layout`, `readOnly`, `ref`; el mensaje de error **se renderiza dentro** (no se exporta un `FieldError` aparte) | los 5 campos, 5 etiquetas, 2 ayudas y 6 mensajes de error de `ContactPage`/`ProjectsPage` |

Se conservan `ui/Container.tsx` (composición interna de `Section`), `ui/ProjectCard.tsx` y `ui/ServiceIcon.tsx`. `ProjectCard` compone `Card` + `Pill` + `ButtonLink variant="quiet"` y recibe `project: Pick<Project, 'slug' | 'title' | 'summary' | 'year' | 'type' | 'featured' | 'technologies'>` (tipo importado con `import type`). El `className` se acepta **solo** para layout (spans de grid, `max-w-*`, `mt-*`, `order-*`); nunca para color, tipografía, radio o sombra.

**Sinónimos documentales (no crear dos archivos):** los cortes presentacionales se nombran según `docs/requirements/07-arquitectura-componentes.md` §3.3–§3.4 (`HeroSection`, `ApproachSection`, `ProjectsFilterBar`, `ProjectCaseStudy`…); `docs/design/08` §5.2 usa `Hero`, `ApproachGrid`, `ProjectFilters`, `CaseStudySection` para el mismo corte. Se implementa **un solo** archivo por corte con el nombre del requisito y las props de `08` §5.2. El requisito 07 propone además `CvLink` y `FieldError`: quedan **absorbidos** por `ButtonLink variant="quiet-underline"` y `Field.error`, respectivamente.

**Mapeos que NO se unifican (P4, AC-ARQ-05/AC-ARQ-13):** `typeLabel` de la tarjeta ("Académico") y del detalle ("Proyecto académico"), y las etiquetas "Correo" (resumen) frente a "Correo electrónico" (campo), se conservan como dos mapas o dos variantes explícitas. Unificarlos sería un cambio de contenido.

**Alternativas consideradas:**

| Alternativa | Por qué no (ahora) |
|---|---|
| **Solo hooks** (`useProjects`, `useContactForm` sin extraer JSX) | Resuelve la lectura de datos, no la duplicación de markup y clases: el archivo de 614 líneas sigue siendo la unidad y la tarjeta sigue sin poder probarse aislada. **Se adopta como complemento**, no como sustituto: la máquina de estados del formulario se extrae a `pages/contact/useContactSubmission.ts` **dentro del contenedor**, porque es orquestación, no presentación |
| **Features por dominio** (`src/features/<dominio>/{ui,model,api}` con barril) | Mejor aislamiento y escala a blog/i18n, pero 7 rutas con un único consumidor cada una producen 7 carpetas, barriles y ceremonia de imports sin segundo consumidor. YAGNI. `sections/<ruta>/` es el subconjunto que se usa hoy y es compatible con una migración posterior a features |
| **Componentes de servidor / RSC** | Eliminaría la hidratación de la página, pero exige runtime de servidor y soporte de RSC: Hostinger sirve estáticos y `vite-react-ssg` prerenderiza sin RSC (ADR-001, ADR-002). Cambiarlo es una decisión de framework y render, no de estructura de componentes |
| **Dejar como está** | Coste inmediato 0 y riesgo 0, pero cada cambio visual paga la duplicación 7–10 veces y la edición de contenido se acerca a la lógica de componentes (RG-06). El coste de aplicar el patrón es acotado (mover JSX, sin tocar estilos) y se paga una sola vez |
| **`pages/<ruta>/{Page.view.tsx, Page.tsx}`** (contenedor y vista en la misma carpeta) | Evita `components/sections`, pero deja el límite invisible: no se puede verificar por ruta de importación. La regla de ESLint es lo que mantiene el patrón en el tiempo, y necesita rutas de archivo distintas |

**Consecuencias:**

- **Positivas:**
  - Una sola fuente de datos por ruta; el contenido sigue siendo el único punto de edición (ADR-008) y ninguna tarjeta vuelve a importar `@/content`.
  - Las primitivas colapsan 7–10 copias de cada cadena: un ajuste de estilo se hace una vez y no se olvida en una página.
  - Testabilidad: `ProjectCard` (ya existe), las secciones y las primitivas se prueban con props literales; el contenedor se prueba como integración de ruta.
  - El límite es mecánico: si alguien vuelve a importar contenido desde `sections`/`ui`, `npm run lint` falla el build.
  - El CSS no aumenta: Tailwind ya deduplica utilidades, así que el ahorro viene del código muerto y de no añadir reglas nuevas; la consolidación en primitivas no debe subir el CSS (`08` §4.5). La única clase nueva es `.nav-bar` (con las declaraciones reales de la cabecera) y el renombrado `.item-menu` → `.nav-item-active`, ambos con 0 píxeles de diferencia.
- **Negativas:**
  - ~25 archivos nuevos y un salto de indirección para leer una sección.
  - Props pasamanos en páginas con 4–5 secciones; se acota a dos niveles (RT-14).
  - Beneficio invisible para el visitante: es deuda técnica pagada a plazo, no una mejora de producto.
  - Tentación de "aprovechar" para corregir desviaciones visuales existentes: prohibido en el mismo hito (RT-16).
- **Riesgos y mitigación:**

| ID | Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|---|
| RT-14 | Props pasamanos: el contenedor pasa 10–15 props por sección | Alta | Bajo | Máximo **2 niveles** desde el contenedor; si se supera, se pasa un objeto de vista tipado (`ContactFormModel`) o se divide la sección. Prohibido introducir contexto de datos |
| RT-15 | Sobre-abstracción: primitivas con variantes que solo usa un sitio | Media | Medio | Solo se extrae lo que aparece **≥ 3 veces byte a byte** o lo que el inventario de `07` §3.5 ya identifica; variantes cerradas; una prop nueva exige enmienda del ADR. `SectionHeader` no absorbe los `h2` de pie y aside (no son cabeceras de sección) |
| RT-16 | Deriva visual al mover JSX (clases reordenadas, `className` "mejorado") | Alta | Alto | Se **copia literal** la cadena de clases; no se corrige ninguna desviación que cambie píxeles. Gate: AC-ARQ-05 (DOM normalizado sin `class`) + AC-ARQ-09 (capturas 9 rutas × 2 temas). Solo se limpia lo que `08` §4.2 demuestra con 0 píxeles (`padding: auto`, regla de error duplicada, `.glass-surface` sin uso, `.nav-bar`/`.nav-item-active`); `text-[11px]` y `px-2.5` se preservan como variantes o deuda registrada (F-02, F-04) |
| RT-17 | Pruebas: imports rotos al renombrar páginas y pérdida de cobertura | Alta | Medio | Renombrar es mecánico (`routes.tsx`, `ContactPage.a11y.test.tsx` → `ContactPageContainer.a11y.test.tsx`); las aserciones no cambian y `ProjectCard`/`ThemeToggle` conservan nombre y API. Total ≥ **235** pruebas y 0 `skip`/`only` |
| RT-18 | Presupuesto: un import de contenido acaba en el chunk de una sección, o el inicio deja de ser eager | Media | Medio | Regla de ESLint en CI; `routes.tsx` mantiene el import eager del inicio y ningún `lazy()` nuevo; medición por ruta al cerrar el hito |
| RT-19 | Deriva documental de nombres (requisito 07 usa `HeroSection`/`ProjectsFilterBar`/`CvLink`/`FieldError`; diseño 08 usa `Hero`/`ProjectFilters` y absorbe `CvLink`/`FieldError`) | Alta | Bajo | Tabla de sinónimos en este ADR: **un solo archivo por corte**, con el nombre del requisito y las props de `08` §5.2; `CvLink` = `ButtonLink variant="quiet-underline"`, `FieldError` = `Field.error`. `diseno` y `producto` alinean sus inventarios en la siguiente revisión, sin cambio de código |

**Enmienda 2026-12-13 (lead) — excepción de `ContactPage` y nombres de archivo:**

- `src/pages/contact/ContactPage.tsx` se mantiene como **contenedor con formulario embebido**. Motivo: concentra una máquina de estados de 5 estados, 4 efectos, 10 refs y validación con foco; extraerlo a un presentacional exigiría 20–30 props/refs y aumentaría el riesgo de regresión funcional sin beneficio para el visitante. Queda registrado como deuda y no como patrón aplicado. Cualquier extracción futura debe pasar por una enmienda de este ADR y mantener intactos los AC de US-07.
- El archivo `src/pages/<ruta>/<Page>.tsx` **es el contenedor**. No se renombra a `*PageContainer.tsx` porque el manifiesto de rutas SSG y las pruebas ya lo referencian; los nombres de ADR-016 son indicativos y el límite verificable es la importación, no el sufijo.

**Presupuesto y criterio de "listo"** (no-regresión; los presupuestos globales de ADR-014/ADR-015 no cambian):

1. `npm run ci` en verde, incluida la nueva regla de límites en `npm run lint`.
2. **CSS ≤ 6,6 KB gzip** (objetivo `08` §4.5: ≤ 6,4 KB) y **JS inicial ≤ 106,92 KB gzip** con techo duro de 110 KB (ADR-015). Si un cambio del refactor supera la referencia, se revierte ese cambio, no se sube el número.
3. **≥ 235 pruebas** en verde, 0 `skip`/`only`, ninguna eliminada.
4. Existen exactamente **7 contenedores** `*PageContainer.tsx` con **0 `className`**; `sections`/`ui` no contienen contenedores.
5. En `src/components/{sections,ui}` solo aparecen `import type` de `@/content` y `@/lib`; ninguna referencia a `import.meta.env` ni llamada a hooks de React (regla `no-restricted-syntax` sobre `MetaProperty[meta.name='import']` y `CallExpression[callee.name=/^use[A-Z]/]`).
6. Paridad de producto según AC-ARQ-05 y AC-ARQ-06: texto, estructura semántica, `aria-*`/`id` y `<head>` equivalentes al normalizar `class`; `verify:build` en verde; **90 capturas** (9 rutas × 2 temas × 320/360/768/1024/1440 px, con `prefers-reduced-motion: reduce`) y 4 PDF de impresión según `08` §2.2. Las imágenes se comparan fuera del repositorio (no se comitean) y `qa` archiva en `docs/qa/` el **registro** de la comparación (commit base, fecha, método, resultado 0 píxeles), no los binarios.
7. WIP del autor resuelto antes del primer cambio (R-ARQ-05).

**Requisitos relacionados:** REQ-01…REQ-12, NFR-01, NFR-02, NFR-03, NFR-07, OB-04, RG-06, RG-08, C-8, ADR-008, ADR-009, ADR-015, `docs/requirements/07-arquitectura-componentes.md` (P1–P5, AC-ARQ-01…AC-ARQ-17, M-ARQ-01…M-ARQ-09).
