# 01 · Revisión de código, arquitectura y release

**Producto:** Portafolio web profesional de Sebastián Quintero · **Rama:** `feat/portfolio-mvp`
**Revisor:** `revisor` · **Fecha:** 2026-12-13 · **Alcance:** diff completo contra `main` (126 archivos, 29 155 inserciones) + lectura de los contratos vinculantes.
**Método:** lectura de código, contratos y configuración. No ejecuté tests, builds ni comandos Git (la shell está denegada en esta sesión); verifiqué por lectura y por la evidencia declarada por `lead`/`devops`/`qa`.

> **Nota de estado:** durante esta revisión `docs/devops/` cambió (pasó de documentar `scripts/release-htaccess.mjs` como paso del release a marcarlo como obsoleto, y corrigió el comando `api:dev`). Las citas a documentación corresponden al estado que leí al cierre; el código (`src/`, `api/`, `shared/`, `scripts/`, `deploy/`, `.github/`, `vercel.json`) es el del diff revisado.

---

## 1. Resumen ejecutivo

La implementación es de calidad alta para el alcance: contrato ejecutable compartido con test de instantáneas, API sin framework con validación Zod como autoridad, SQL íntegramente parametrizado, logs con lista blanca, CORS por lista blanca con `Vary`, CSP estricta con hashes inyectados en build y 171 pruebas de API sobre dobles deterministas. No encontré ningún **Blocker** (sin bug de correctness/seguridad demostrable, sin pérdida de datos, sin secreto expuesto).

Lo que impide aprobar sin cambios son cuatro divergencias con contratos que el propio proyecto declara vinculantes:

1. El cliente **genera una `Idempotency-Key` nueva en cada intento** y no implementa el timeout de 10 s ni el reintento con la misma clave (`docs/architecture/03-contratos-api.md` §4 nota 3, §7.1, §7.2). En un timeout de red con fila ya persistida, el reintento del usuario crea un **mensaje y un correo duplicados**.
2. **No hay gestión de foco ni anuncio al cambiar de ruta** en cliente (ADR-009 §2, `docs/design/05-accesibilidad.md` A11Y-KBD-10): requisito explícito de accesibilidad, no una preferencia.
3. El **presupuesto de 10 s no se aplica al conjunto** de operaciones de base de datos de `/api/contact` (hasta 5 × 5 s): la promesa del contrato de responder `503` antes del límite de la plataforma no se cumple en el peor caso.
4. Los **gates del artefacto no detectan un build sin dominio/endpoint de producción**: el canonical se compara contra el mismo valor de entorno que lo genera (tautología) y nadie valida la `action` del formulario, que sin `VITE_API_BASE_URL` apunta al sitio estático y devuelve 404.

El resto son 23 hallazgos menores (20 de código y 3 de seguridad/privacidad detallados en `02-seguridad-privacidad.md`) y 6 nits: exposiciones de archivos de test como funciones de Vercel, caché inmutable de una fuente sin hash en `/fonts/`, `serviceId` sin mensaje de error ni foco, ausencia de `<h1>` en el estado de éxito, `axe-core` instalado pero sin usar, entre otros.

**Veredicto: CAMBIOS REQUERIDOS** (0 bloqueantes, 4 majors, 23 minors, 6 nits). Ver §12.

---

## 2. Tabla resumen de hallazgos

| ID | Severidad | Área | Archivo:línea | Hallazgo |
|---|---|---|---|---|
| REV-01 | **Major** | Correctness / contrato | `src/lib/contact-client.ts:30-50`, `src/pages/contact/ContactPage.tsx:124-134` | Clave de idempotencia por petición, sin AbortController ni reintento con la misma clave |
| REV-02 | **Major** | Accesibilidad | `src/layouts/RootLayout.tsx:6-16` (+ páginas) | Sin foco al `h1` ni anuncio al cambiar de ruta en cliente |
| REV-03 | **Major** | Correctness / timeouts | `api/contact.ts:51,219,293-360`, `api/_lib/db.ts:10` | El presupuesto de 10 s no cubre las llamadas a BD; puede morir en la plataforma |
| REV-04 | **Major** | Release / gates | `scripts/postbuild.ts:63-70`, `src/pages/contact/ContactPage.tsx:215`, `src/lib/seo.ts:1-8`, `scripts/verify-build.ts:11,80` | Build "verde" sin dominio/API de producción: canonical `example.com` y formulario roto |
| REV-05 | Minor | Contrato API | (falta `api/[...]/`) `vercel.json:1-30` | `/api/*` desconocido no devuelve `404 not_found` del catálogo |
| REV-06 | Minor | Rendimiento / caché | `deploy/.htaccess:78-80`, `index.html:15` | Fuente sin hash servida `immutable` 1 año |
| REV-07 | Minor | Configuración / Vercel | `api/*.test.ts`, `vercel.json:4-9` | Tests bajo `api/` publicados como funciones |
| REV-08 | Minor | Privacidad | `src/content/privacy.ts:36`, `api/_lib/throttle.ts:32-42` | La política omite el procesamiento de IP (HMAC) para el rate limit |
| REV-09 | Minor | Accesibilidad | `src/pages/contact/ContactPage.tsx:164-192` | El estado de éxito elimina el único `<h1>` de la página |
| REV-10 | Minor | Accesibilidad | `src/pages/contact/ContactPage.tsx:30,99-106,348` | Error de `serviceId` no se muestra ni recibe foco; `aria-describedby` colgante |
| REV-11 | Minor | Accesibilidad | `src/pages/contact/ContactPage.tsx:434-441` | Sin `role="status"`/`aria-busy` durante el envío (diseño 04 §6) |
| REV-12 | Minor | QA / a11y | `package.json:51` | `axe-core` instalado y nunca usado; sin gate automatizado |
| REV-13 | Minor | Seguridad / gates | `scripts/verify-build.ts:149-153` | El escaneo de secretos solo mira `index.html`, no el bundle |
| REV-14 | Minor | Contrato / contenido | `src/pages/home/HomePage.tsx:50-52` | "Hablemos" no propaga `motivo=other` (contrato §11) |
| REV-15 | Minor | Versionado | `docs/architecture/01-stack.md:271,295`, `.env.example:4` | `dist/version.json` y `VITE_APP_VERSION` no existen en código |
| REV-16 | Minor | Seguridad (riesgo) | `api/_lib/http.ts:56-68` | Precedencia de `x-forwarded-for` no portable fuera de Vercel |
| REV-17 | Minor | Configuración | `api/_lib/config.ts:91-97`, `api/_lib/email.ts:81-82` | `EMAIL_DRIVER=resend` sin remitente/destino no falla; todo envío falla en silencio |
| REV-18 | Minor | SEO | `scripts/postbuild.ts:43-60`, `src/pages/not-found/NotFoundPage.tsx:9` | El `postbuild` sobrescribe el título de `404.html` con el fallback genérico |
| REV-19 | Minor | Mantenibilidad | `src/pages/*/*.tsx` (`routeMeta[N]!`), `src/components/seo/Seo.tsx:21` | Índices mágicos y nombre del sitio duplicado fuera de `site` |
| REV-20 | Minor | Mantenibilidad | `package.json:32`, `src/pages/project-detail/ProjectDetailPage.tsx:104` | `markdown-it` como dependencia de producción sin uso; prosa renderizada como texto plano |
| REV-21 | Minor | Verificación | `api/_lib/testing.ts` (dobles), `shared`, `api` | El SQL real nunca se ejecuta contra Postgres en CI |
| REV-22 | Minor | Seguridad (defensa) | `src/components/seo/JsonLd.tsx:5` | `dangerouslySetInnerHTML` sin escapar `</script>` en el JSON-LD |
| REV-29 | Minor | Privacidad | `api/contact.ts:268-279`, `src/content/privacy.ts:8` | `policyVersion` no se contrasta con la versión vigente en servidor |
| REV-30 | Minor | Privacidad / legal | `src/content/privacy.ts:31,36` | Transferencia internacional a procesadores (Vercel/Neon/Resend) no informada |
| REV-31 | Minor | Seguridad (abuso) | `api/health.ts:50-57,87-101` | `/api/health` sin rate limit y coste de BD por petición |
| REV-23 | Nit | Tokens / diseño | `src/components/layout/Header.tsx:76`, `src/components/ui/ProjectCard.tsx:38` | `bg-black/50` fuera de tokens y `--overlay-scrim` sin uso; chips con borde sutil |
| REV-24 | Nit | Mantenibilidad | `src/content/schema.ts:93`, `src/content/types.ts:1`, `src/styles/tokens.css:63` | Código/tokens muertos (`pendingSchema`, `PENDING`, `--radius-card`) |
| REV-25 | Nit | PWA | `public/site.webmanifest:8`, `index.html:7` | `theme_color` del manifiesto ≠ `theme-color` del HTML |
| REV-26 | Nit | SEO | `scripts/generate-sitemap.ts:10,44` | `lastmod` = fecha de build en todas las URLs |
| REV-27 | Nit | Correctness | `api/_lib/http.ts:416` | `Origin` vacío se trata como ausente |
| REV-28 | Nit | Accesibilidad | `src/components/ui/ProjectCard.tsx:26`, `src/pages/home/HomePage.tsx:86` | Tarjetas usan `<h2>` bajo una sección con `<h2>` (outline plano) |

---

## 3. Bloqueantes

**Ninguno.** No encontré un defecto de correctness/seguridad demostrable, ni pérdida de datos, ni secreto expuesto, ni incumplimiento grave que impida el merge. Los majors son divergencias con contratos que el proyecto declara vinculantes; se corrigen sin rediseño.

---

## 4. Majors

### REV-01 · La `Idempotency-Key` se genera por petición y no hay timeout ni reintento idempotente

**Archivo:línea:** `src/lib/contact-client.ts:30-36` (generación), `:42-50` (fetch), `src/pages/contact/ContactPage.tsx:108-158` (envío).

**Qué está mal**
`submitContact()` llama a `idempotencyKey()` en cada invocación, de modo que cada clic en "Enviar mensaje" envía una clave distinta. Además el `fetch` no lleva `AbortController` (sin timeout de 10 s) y no existe el reintento manual con la misma clave.

**Por qué importa**
El contrato es explícito: el cliente genera la clave **al montar** el formulario y **la reutiliza** en reintentos del mismo envío (`docs/architecture/03-contratos-api.md:172`), con `AbortController` a 10 s y "máximo 1 reintento manual… con la misma `Idempotency-Key`" (`:181`). El diseño de formulario incluso exige un botón "Reintentar" que use la misma clave (`docs/design/04-formulario-y-estados.md:233`). Con la implementación actual, el escenario típico —el servidor persiste la fila y la respuesta se pierde por red lenta— termina en un **segundo mensaje y un segundo correo** al pulsar de nuevo. Es exactamente el fallo que el índice único y la idempotencia existían para evitar.

**Dirección de solución**
Generar la clave una vez por envío (p. ej. `useRef(crypto.randomUUID())` al montar, regenerada solo tras éxito) y pasarla como argumento a `submitContact`; añadir `AbortController` con 10 s; exponer un botón "Reintentar" que reuse la clave guardada.

**Cómo verificarlo**
Test: dos llamadas a `submitContact` con el mismo payload devuelven la misma cabecera `Idempotency-Key`; prueba manual con `fetch` interceptado (abortar la respuesta y reintentar) y comprobar en BD que hay una sola fila.

---

### REV-02 · Sin gestión de foco ni anuncio al navegar entre rutas (SPA)

**Archivo:línea:** `src/layouts/RootLayout.tsx:6-16` (layout sin `useLocation`); no existe ningún efecto de foco en `src/pages/**` (verificado por búsqueda de `useLocation`/`focus()`).

**Qué está mal**
La navegación es de cliente (React Router). Al cambiar de ruta, el foco permanece en el enlace pulsado, dentro del contenido anterior, y no se coloca en el `h1` de la página nueva.

**Por qué importa**
Es un patrón obligatorio del ADR-009 §2: "al cambiar de ruta, foco al `h1` (`tabindex="-1"`) y `document.title` actualizado" (`docs/architecture/04-adrs.md:212`), y un criterio de la especificación de accesibilidad (`docs/design/05-accesibilidad.md:54`, A11Y-KBD-10). Para un usuario de teclado o lector de pantalla, la navegación interna no anuncia que la página cambió; afecta a WCAG 2.4.3 (orden del foco) y a la comprensión del contexto.

**Dirección de solución**
Efecto en `RootLayout` sobre `location.pathname`: localizar el `h1` de `<main>` (`main.querySelector('h1')`), añadirle `tabindex="-1"` si falta y llamarlo a `focus({ preventScroll: true })`; subir el scroll arriba solo cuando corresponda.

**Cómo verificarlo**
Navegar con `Tab` + `Enter` desde el menú y comprobar en DevTools que `document.activeElement` es el `h1`; con NVDA/VoiceOver, que se anuncia el encabezado nuevo.

---

### REV-03 · El presupuesto de 10 s no cubre las operaciones de base de datos

**Archivo:línea:** `api/contact.ts:51` (`TOTAL_BUDGET_MS = 9000`), `:219` (deadline), `:293-315` (lookup), `:317-341` (throttle), `:344-360` (insert), `:369-388` (correo con `remaining`), `api/_lib/db.ts:10` (5 s por consulta).

**Qué está mal**
El `deadline` solo se consulta para acotar el envío de correo. Antes de llegar ahí, el handler puede ejecutar hasta cinco consultas secuenciales (lookup de idempotencia + 3 buckets de throttle + insert), cada una con hasta 5 s de timeout → **hasta ~25 s** antes de que el deadline se evalúe.

**Por qué importa**
El contrato promete: "Timeout interno: DB 5 s, correo 5 s, total de la función 10 s (`maxDuration`), **que devuelve `503` antes que el límite de la plataforma**" (`docs/architecture/03-contratos-api.md:80`, §7.2). Con una base lenta o caída parcial, la plataforma mata la función y el visitante recibe un error genérico (502/504) en lugar del `503` con `retryAfterSeconds` y el canal alternativo. Peor aún: si el insert llegó a commitear y la respuesta se pierde, se combina con REV-01 para producir un duplicado.

**Dirección de solución**
Pasar `deadline` a cada `db.query` (`timeoutMs = Math.min(DEFAULT_DB_TIMEOUT_MS, deadline - Date.now())`) y devolver `503` cuando `remaining <= 0` antes de iniciar cada paso. Complementarlo con `ALTER ROLE ... SET statement_timeout = '5s'` (ya indicado en `api/README.md:82`) como segunda red.

**Cómo verificarlo**
Test con un `SqlClient` que retrasa 5 s por consulta: la respuesta debe ser `503` en < 10 s; en producción, simular latencia de Neon y medir el tiempo total.

---

### REV-04 · Los gates del artefacto no detectan un build sin dominio/endpoint de producción

**Archivo:línea:** `scripts/postbuild.ts:63-70` (`siteHost()` cae a `example.com`), `src/pages/contact/ContactPage.tsx:22,215` (`action` relativa si falta `VITE_API_BASE_URL`), `src/lib/seo.ts:1-8` (mismo fallback), `scripts/verify-build.ts:11,80` (canonical comparado contra el mismo valor).

**Qué está mal**
`npm run build` sin `SITE_DOMAIN`/`VITE_SITE_URL` produce `canonical`, `og:url` y `og:image` con `https://example.com`, una CSP cuyo `connect-src`/`form-action` apunta a `example.com` y un formulario con `action="/api/contact"` (mismo origen estático, que en Hostinger devuelve 404). `verify:build` **pasa**: compara el canonical contra `VITE_SITE_URL ?? 'https://example.com'`, es decir, contra el mismo valor que lo generó. Tampoco verifica la `action` del formulario ni que `VITE_API_BASE_URL` exista.

**Por qué importa**
El pipeline presenta el gate como la red de seguridad del release ("Gates del artefacto"), pero para dos propiedades críticas es circular. Un build accidental sin `.env` se publica con metadatos falsos y con el formulario sin JavaScript roto, y la comprobación automática no lo detecta (solo la prueba manual de la checklist). Contradice el objetivo de "despliegue y configuración reproducibles".

**Dirección de solución**
En modo release (`STRICT_CONTENT=1`) exigir `VITE_SITE_URL` y `VITE_API_BASE_URL` con host real (rechazar `example.com`, `localhost` y valores vacíos) y fallar el build; en `verify:build`, comparar el canonical contra un valor explícito de release y exigir que la `action` prerenderizada del formulario empiece por `https://api.<host>/api/contact`.

**Cómo verificarlo**
`Remove-Item .env*` (o shell limpio) → `npm run build` + `npm run verify:build` deben fallar; con las variables correctas, deben pasar y la `action` del HTML debe ser absoluta al API.

---

## 5. Minors

### REV-05 · `/api/*` desconocido no devuelve el `404 not_found` del contrato
**Archivo:línea:** no existe handler catch-all en `api/`; `vercel.json:1-30` no tiene rewrites.
**Qué/por qué:** el contrato exige `404` con `{ ok:false, error:{ code:"not_found", requestId } }` para cualquier ruta bajo `/api/` (`docs/architecture/03-contratos-api.md:38`). Hoy Vercel responde su 404 HTML sin envoltura ni `X-Request-Id`; un cliente que dependa del catálogo recibe otra forma.
**Solución:** añadir `api/[...notfound].ts` que devuelva el sobre del contrato; o un rewrite en `vercel.json` hacia un handler que lo haga.
**Verificación:** `curl -i https://api.<dominio>/api/nope` → 404 JSON con `not_found`.

### REV-06 · Fuente sin hash servida como inmutable durante un año
**Archivo:línea:** `deploy/.htaccess:78-80` (`SetEnvIf ^/fonts/ IS_HASHED_ASSET`) y `:119`; `index.html:15`; `src/styles/base.css:7`.
**Qué/por qué:** `/fonts/inter-latin.woff2` es una URL estable (sin hash), pero recibe `Cache-Control: public, max-age=31536000, immutable`. Si el autor actualiza la fuente, los visitantes recurrentes seguirán con la versión vieja hasta un año. `docs/devops/01-infraestructura.md:124` afirma que esos activos tienen "nombre con hash", lo que no es cierto para `/fonts/`.
**Solución:** quitar el `SetEnvIf` de `/fonts/` (dejar `must-revalidate`) o mover las fuentes a `/assets/` con nombre hasheado.
**Verificación:** `curl -sI https://<dominio>/fonts/inter-latin.woff2` y comparar con el comportamiento esperado tras cambiar el archivo.

### REV-07 · Los archivos de test bajo `api/` se publican como funciones de Vercel
**Archivo:línea:** `api/contact.test.ts`, `api/health.test.ts`, `api/cron/maintenance.test.ts`; `vercel.json:4-9` (`functions: "api/**/*.ts"`).
**Qué/por qué:** Vercel ignora por convención los archivos que empiezan por `_` (por eso `api/_lib/` está bien), pero no los `*.test.ts`. Cada uno puede quedar expuesto como `/api/contact.test`, `/api/health.test`, etc., importando `vitest` en producción: superficie innecesaria y ruido en logs/monitorización.
**Solución:** añadir `.vercelignore` con `api/**/*.test.ts` o mover los tests fuera de `api/`.
**Verificación:** listado de funciones del primer deploy (o `vercel build`) sin entradas `*.test`.

### REV-08 · La política de privacidad omite el tratamiento de la IP (hash) para el rate limit
**Archivo:línea:** `src/content/privacy.ts:36` ("No se registran direcciones IP ni agentes de usuario crudos"); `api/_lib/throttle.ts:32-42`; ADR-012 §3 (`docs/architecture/04-adrs.md:278`).
**Qué/por qué:** la IP sí se procesa: se calcula `HMAC(pepper, IP)` y se guarda hasta 1 h en `contact_throttle`. La afirmación es literalmente cierta ("crudos") pero incompleta: no informa de la finalidad de seguridad, del carácter pseudonimizado ni del plazo. Choca con transparencia/minimización (NFR-05/NFR-10) y con lo que el propio ADR describe.
**Solución:** añadir a `/privacidad` una frase del tipo "para prevenir abuso se usa un identificador derivado de la IP, no reversible sin la clave del servidor, que se borra en ≤ 1 h y no se asocia al mensaje".
**Verificación:** leer `/privacidad` y `contact_throttle` y comprobar que coinciden.

### REV-09 · El estado de éxito del formulario elimina el único `<h1>` de la página
**Archivo:línea:** `src/pages/contact/ContactPage.tsx:164-192` (rama `status === 'success'` con `<h2>` y sin `<h1>`).
**Qué/por qué:** el criterio A11Y-STR-03 y el ADR-009 §1 exigen "un único `h1` por página"; al sustituir todo el contenido por el panel de éxito, `/contacto/` queda sin `h1`. Además el foco se mueve a un `h2`.
**Solución:** o bien mantener el `h1` de la página y usar el `h2` como subencabezado del panel, o convertir el encabezado de éxito en `h1` (ajustando el diseño).
**Verificación:** enviar el formulario y revisar el outline de encabezados y axe (`page-has-heading-one`).

### REV-10 · El error de `serviceId` no se muestra ni recibe foco; `aria-describedby` apunta a un id inexistente
**Archivo:línea:** `src/pages/contact/ContactPage.tsx:30` (`fieldOrder` sin `serviceId`), `:99-106` (foco), `:348` (`aria-describedby`), ausencia de `id="serviceId-error"`.
**Qué/por qué:** si el servidor devuelve `{ field: "serviceId" }` (posible con un valor manipulado o un cambio futuro del cliente), el usuario no ve el mensaje, el `aria-describedby` referencia un elemento que no existe y el foco no se mueve. Rompe el patrón de errores por campo del diseño (`docs/design/04-formulario-y-estados.md:358`).
**Solución:** renderizar `<p id="serviceId-error">` con `messageForField('serviceId', code)` y añadir `serviceId` a `fieldOrder`.
**Verificación:** forzar un 422 con `serviceId` inválido (test o `.http`) y comprobar mensaje + foco.

### REV-11 · Sin feedback accesible durante el envío
**Archivo:línea:** `src/pages/contact/ContactPage.tsx:434-441`.
**Qué/por qué:** el diseño especifica `aria-busy="true"` en el `<form>`, `readonly` en los campos de texto y una región `role="status"` con "Enviando mensaje…" (`docs/design/04-formulario-y-estados.md:230`). La implementación solo cambia el texto del botón; un lector de pantalla no recibe confirmación de que el envío está en curso, y en redes lentas el silencio invita a reenviar (agravando REV-01).
**Solución:** añadir una región `role="status"` visible/oculta y `aria-busy` al formulario; opcionalmente `readOnly` en los campos.
**Verificación:** con NVDA, enviar y comprobar el anuncio inmediato; medir con throttling de red.

### REV-12 · `axe-core` instalado y sin usar: no hay gate automatizado de accesibilidad
**Archivo:línea:** `package.json:51`; sin importaciones en `src/**` (verificado por búsqueda).
**Qué/por qué:** el ADR-009 §6 exige "axe en componentes (Vitest+jsdom)" y el diseño lo lista como verificación automatizada (`docs/design/05-accesibilidad.md:20`). Hoy solo hay dos tests de componente sin `axe`, por lo que la accesibilidad depende de una medición Lighthouse manual declarada y no reproducible en CI. Además es una dependencia muerta.
**Solución:** añadir `jest-axe`/`axe-core` a los tests de `ContactPage`, `Header` (diálogo) y páginas, o retirar la dependencia y documentar que el gate es manual.
**Verificación:** `npx vitest run src` debe ejecutar aserciones `toHaveNoViolations`.

### REV-13 · El escaneo de secretos del gate solo cubre `index.html`
**Archivo:línea:** `scripts/verify-build.ts:149-153`.
**Qué/por qué:** ADR-010 §4 afirma que `verify:build` "escanea `dist/`" buscando patrones de clave; el código solo analiza `home`. Un secreto importado por error en un módulo acabaría en `dist/assets/*.js` sin ser detectado. La checklist lo cubre a mano (`04-release.md:96`), pero el gate automático da falsa cobertura.
**Solución:** recorrer todos los archivos de `dist` (saltando binarios) con los patrones actuales.
**Verificación:** insertar temporalmente `sk_live_AAAA…` en un componente y comprobar que el gate falla.

### REV-14 · El CTA "Hablemos" no propaga el motivo `other`
**Archivo:línea:** `src/pages/home/HomePage.tsx:50-52`.
**Qué/por qué:** el contrato de contenido exige que el motivo derive del CTA: "'Hablemos' → `other`; 'Trabajemos juntos'/servicio → `freelance`; empleo → `job`", con prueba de mapeo (`docs/architecture/03-contratos-api.md:760`). Servicios sí pasa `?motivo=freelance`; el CTA secundario del inicio deja el motivo vacío.
**Solución:** `href="/contacto/?motivo=other"` y un test de mapeo CTA → `reason`.
**Verificación:** clic en "Hablemos" y comprobar `select#reason` preseleccionado.

### REV-15 · `dist/version.json` y `VITE_APP_VERSION` no existen en código
**Archivo:línea:** `docs/architecture/01-stack.md:271,295`; `.env.example:4`; `.github/workflows/ci.yml:34`; `docs/devops/04-release.md:55,71`.
**Qué/por qué:** la arquitectura declara que la versión se estampa en `dist/version.json` y en el pie; el frontend no lee `VITE_APP_VERSION` en ningún sitio y no se genera `version.json`. Los operadores configuran una variable que nadie consume y se pierde la trazabilidad versión↔artefacto que la propia arquitectura exige.
**Solución:** implementar `version.json` + lectura en el pie, o retirar la variable del ejemplo, CI y runbook y documentar la trazabilidad vía `APP_VERSION` de `/api/health`.
**Verificación:** `grep -r VITE_APP_VERSION src scripts` → sin usos; comprobar `dist/version.json`.

### REV-16 · La extracción de IP confía en `x-forwarded-for` antes que en las cabeceras de plataforma
**Archivo:línea:** `api/_lib/http.ts:56-68`.
**Qué/por qué:** en Vercel la cabecera la sobrescribe la plataforma (documentado por Vercel), así que **hoy no es explotable**; pero el ADR-003 vende los handlers como portables (Cloudflare Workers) y `vercel dev`/otro proxy no garantizan esa reescritura. Fuera de Vercel, la primera entrada es controlada por el cliente y permitiría rotar el bucket `ip:`; el bucket `email:` seguiría limitando.
**Solución:** priorizar `x-vercel-forwarded-for`/`x-real-ip` y documentar el límite de confianza (o leer el último salto cuando no se esté en Vercel).
**Verificación:** en `vercel dev`/servidor local, enviar `X-Forwarded-For` aleatorio por petición y comprobar si el 429 se evita o no.

### REV-17 · Configuración de Resend incompleta no falla: los mensajes se guardan pero nunca se notifican
**Archivo:línea:** `api/_lib/config.ts:91-97`; `api/_lib/email.ts:81-82`.
**Qué/por qué:** con `EMAIL_DRIVER=resend` y `CONTACT_FROM_EMAIL`/`CONTACT_TO_EMAIL` ausentes, `loadConfig` no falla; `send()` comprueba solo `apiKey` y llama a Resend con `from: ''`/`to: ['']`. Todos los envíos fallan, se reintentan 5 veces y el health queda `degraded`, pero `/api/contact` sigue respondiendo 200 (correcto por ADR-011) y nadie recibe el mensaje hasta que el autor mire la BD.
**Solución:** validar en `loadConfig` que, si `driver === 'resend'`, `from`/`to` existen (ConfigError → 503 en el API y `degraded` explícito), o no intentar el envío cuando `!isEmailConfigured(config)`.
**Verificación:** test de config con `EMAIL_DRIVER=resend` sin `to`; debe lanzar `ConfigError` o marcar la notificación como no configurada.

### REV-18 · El `postbuild` sobrescribe el título de `404.html`
**Archivo:línea:** `scripts/postbuild.ts:43-60` (`titleByPath` no incluye `/404/`), `src/pages/not-found/NotFoundPage.tsx:8-12`.
**Qué/por qué:** `normalizeHead` elimina los `<title>` y escribe el del mapa; para `dist/404/index.html` la ruta calculada es `/404/`, no está en `titleByPath`, y queda "Portafolio — Sebastián Quintero" en lugar de "Página no encontrada — Sebastián Quintero". Ningún gate comprueba el título del 404 (solo que no tenga canonical interno).
**Solución:** añadir `['/404/', ...]` a `titleByPath` (y comprobar el título en `verify:build`).
**Verificación:** abrir `/ruta-inexistente` y leer el `<title>`.

### REV-19 · Metadatos por índice mágico y nombre del sitio duplicado
**Archivo:línea:** `src/pages/contact/ContactPage.tsx:20`, `src/pages/home/HomePage.tsx:14`, `src/pages/about/AboutPage.tsx:7`, `src/pages/services/ServicesPage.tsx:7`, `src/pages/projects/ProjectsPage.tsx:9`, `src/pages/privacy/PrivacyPage.tsx:7`; `src/components/seo/Seo.tsx:21`; `src/pages/project-detail/ProjectDetailPage.tsx:41`; `src/pages/not-found/NotFoundPage.tsx:9`; `src/pages/contact-thanks/ThanksPage.tsx:9`; `src/content/route-meta.ts:3`.
**Qué/por qué:** cada página toma su meta con `routeMeta[N]!`; reordenar el manifiesto cambia silenciosamente títulos/descriptions (el contrato dice que el manifiesto es la fuente única, y `verify:build` solo verificaría que el título coincide con el nuevo orden). Además el nombre del sitio está escrito a mano en 6 sitios pese a existir `site.name`.
**Solución:** resolver por ruta (`routeMeta.find(m => m.path === '/contacto/')`, con fallo de build si falta) y usar `site.name` en títulos, `og:site_name` y `SITE_NAME`.
**Verificación:** intercambiar dos entradas de `routeMeta` en un test y comprobar que las páginas no cambian de meta.

### REV-20 · `markdown-it` es dependencia de producción sin uso; la prosa se renderiza como texto plano
**Archivo:línea:** `package.json:32`, `src/pages/project-detail/ProjectDetailPage.tsx:104` (`whitespace-pre-line`).
**Qué/por qué:** el ADR-008 §3 define la prosa larga "renderizada con `markdown-it` (`html: false`)". No hay ninguna importación en `src/`/`scripts/`; el contenido se muestra literal. Si el autor escribe Markdown en los casos de estudio, se verán los asteriscos. La dependencia y `@types/markdown-it` solo engordan la instalación.
**Solución:** decidir: o renderizar con `markdown-it` (con `html:false`, escapando por defecto) o retirar la dependencia y documentar que la prosa es texto plano.
**Verificación:** buscar usos (`grep markdown-it src scripts`) y probar un texto con `**negrita**`.

### REV-21 · El SQL real nunca se ejecuta contra Postgres en CI
**Archivo:línea:** `api/_lib/testing.ts` (dobles en memoria); `api/*.test.ts`; no hay test de integración con BD.
**Qué/por qué:** el contrato permite dobles (`03-contratos-api.md:772`), pero el SQL de producción (`ON CONFLICT ... WHERE`, `make_interval(secs => $2::double precision)`, `least(...)`, el índice parcial y los `CHECK`) solo se valida en runtime. Con la base aún sin crear, el primer `npm run db:migrate` será también la primera ejecución real del esquema y del upsert.
**Solución:** un test de integración `it.skipIf(!process.env.TEST_DATABASE_URL)` que aplique `0001_init.sql` en una rama Neon efímera y ejecute insert duplicado + throttle + purga; o un job manual documentado antes del primer release.
**Verificación:** ejecutar la suite contra una rama Neon y comprobar los mismos casos que los dobles.

### REV-22 · JSON-LD inyectado con `dangerouslySetInnerHTML` sin endurecer
**Archivo:línea:** `src/components/seo/JsonLd.tsx:5`.
**Qué/por qué:** `JSON.stringify` escapa comillas pero no la secuencia `</script>`; si un valor de contenido (nombre, rol, `sameAs`) llegara a incluirla, se rompería el bloque y se abriría la puerta a inyección. Hoy el contenido es estático y controlado, por lo que el riesgo es bajo, pero el esquema de contenido no prohíbe `<`/`>` en esas cadenas (`src/content/schema.ts:93` define `pendingSchema` con esa restricción y **no se usa**).
**Solución:** `JSON.stringify(data).replace(/</g, '\\u003c')` (patrón estándar) y/o aplicar la restricción de caracteres al contenido que alimenta el JSON-LD.
**Verificación:** test unitario con `name: '</script><script>alert(1)</script>'` y comprobar que el HTML no cierra el bloque.

---

## 6. Nits

- **REV-23 · Colores fuera de tokens y borde incorrecto.** `src/components/layout/Header.tsx:76` usa `backdrop:bg-black/50` mientras `--overlay-scrim` existe en `src/styles/tokens.css:25,44` y no se usa; `src/components/ui/ProjectCard.tsx:38` usa `border-line` (`--border-subtle`) en chips, cuando la regla 3 de `docs/design/01-sistema-visual.md:143` exige `--border-strong` para chips y límites funcionales.
- **REV-24 · Código/tokens muertos.** `pendingSchema` (`src/content/schema.ts:93`), `PENDING` (`src/content/types.ts:1`) y `--radius-card` (`src/styles/tokens.css:63`) sin uso; `critters` está deprecado en el lockfile (línea 3853) y no se usa.
- **REV-25 · `theme_color` incoherente.** `public/site.webmanifest:8` declara `#880000`; `index.html:7` declara `#FFFFFF`. Unificar (o justificar el cambio de color de barra en PWA).
- **REV-26 · `lastmod` del sitemap.** `scripts/generate-sitemap.ts:10,44` estampa la fecha de build en todas las URLs; cada release declara que todo cambió. Aceptable en el MVP; conviene derivarlo del contenido.
- **REV-27 · `Origin` vacío.** `api/_lib/http.ts:416` trata `Origin: ""` como ausente (permitido). No es explotable desde navegadores, pero conviene distinguir "sin cabecera" de "cabecera vacía" y rechazar lo segundo.
- **REV-28 · Nivel de encabezado de tarjetas en el inicio.** `src/components/ui/ProjectCard.tsx:26` usa `<h2>`; en el inicio eso queda al mismo nivel que el `<h2>` de la sección "Proyectos" (`src/pages/home/HomePage.tsx:86`). No salta niveles (axe pasa), pero aplana el outline; en el inicio correspondería `<h3>`.

---

## 7. Lo que está bien resuelto (breve)

- **Contrato ejecutable y congelado:** `shared/contact-contract.ts` es fuente única y `shared/contract.limits.test.ts` congela límites, enums y códigos; el esquema es `strict()` y rechaza campos desconocidos con `body/invalid_value` como manda el contrato.
- **SQL íntegramente parametrizado** en `contact-service.ts`/`throttle.ts`; el `upsert` del throttle es atómico y usa el reloj de la base; el índice único parcial y el `ON CONFLICT (idempotency_key) WHERE ...` están bien alineados con la migración.
- **Antispam en el orden correcto:** honeypot y `formElapsedMs` se evalúan antes de validar, con descarte silencioso indistinguible (200/303) y sin persistir ni notificar; la idempotencia se consulta antes de gastar cuota.
- **Logs con lista blanca** (`api/_lib/log.ts`) y `errorCodeOf` que nunca devuelve el mensaje del error; los tests de higiene de logs cubren nombre, email y mensaje.
- **CORS correcto:** eco solo de orígenes permitidos, `Vary: Origin` siempre, sin `Allow-Credentials`, `403` para orígenes ajenos también en preflight.
- **Cron protegido** con comparación en tiempo constante sobre digests y `503` si falta `CRON_SECRET` (falla cerrado).
- **CSP estricta y coherente:** `beasties` desactivado, hashes SHA-256 calculados en `postbuild` y verificados por `verify:build`; el build falla si queda `[DOMINIO]` o si no hay scripts inline.
- **`.htaccess` sin catch-all**, `ErrorDocument 404` real, `Options -MultiViews`, bloqueo de dotfiles y cabeceras completas (`nosniff`, HSTS, `X-Frame-Options`, `Permissions-Policy`, COOP).
- **Tokens de diseño** aplicados: no hay colores fuera de tokens en `src` salvo el caso de REV-23; `:focus-visible` global, `prefers-reduced-motion` y skip link correctos.
- **Cadena de suministro de CI:** permisos mínimos (`contents: read`), acciones fijadas por SHA, `npm ci`, artefacto con ocultos y `npm audit` no bloqueante por decisión explícita (D-26).
- **Pruebas de API sólidas** (171 en `api/`/`shared`): éxito, 422 por campo, consentimiento, idempotencia concurrente, 429 por los tres buckets, descarte silencioso, 413/415/400, CORS/405, 503, rama urlencoded y ausencia de PII en logs.

---

## 8. Divergencias de contrato y checklist vs realidad

| Referencia | Qué dice | Qué hay | Estado |
|---|---|---|---|
| `docs/architecture/03-contratos-api.md:172,181` | Clave generada al montar y reutilizada; `AbortController` 10 s | Clave por petición, sin timeout ni reintento idempotente | **REV-01** |
| `docs/architecture/03-contratos-api.md:38` | `404 not_found` para cualquier ruta bajo `/api/` | Vercel devuelve su 404 HTML | REV-05 |
| `docs/architecture/03-contratos-api.md:80,§7.2` | `503` antes del límite de 10 s | Hasta ~25 s de BD antes de evaluar el deadline | **REV-03** |
| `docs/architecture/03-contratos-api.md:760` | Motivo derivado del CTA ("Hablemos" → `other`) | "Hablemos" sin `motivo` | REV-14 |
| `docs/architecture/04-adrs.md:212` (ADR-009 §2) | Foco al `h1` al cambiar de ruta | No implementado | **REV-02** |
| `docs/architecture/04-adrs.md:216` (ADR-009 §6) | axe en componentes (Vitest) | `axe-core` sin uso | REV-12 |
| `docs/architecture/04-adrs.md:235` (ADR-010 §4) | `verify:build` escanea `dist/` | Solo `index.html` | REV-13 |
| `docs/architecture/01-stack.md:271` | Versión en `dist/version.json` | No existe; `VITE_APP_VERSION` sin uso | REV-15 |
| `docs/design/04-formulario-y-estados.md:230,233` | `role="status"`/`aria-busy` al enviar; "Reintentar" con la misma clave | Sin región de estado ni reintento idempotente | REV-11, REV-01 |
| `docs/devops/05-checklist-release.md:37` | `release-htaccess.mjs` obsoleto, no ejecutar | Correcto: el script sigue en el repo pero los docs ya avisan; `verify:build` fallaría si se ejecutara | Aceptado (deuda: borrar el script) |
| `docs/devops/05-checklist-release.md:28` | `vercel.json` "escrito" | Sin `.vercelignore`; tests potencialmente publicados | REV-07 |
| `docs/devops/03-entornos.md:147` | No existe `npm run api:dev` (desfase reportado) | Correcto, ya corregido en la tabla (línea 79) | OK |
| `docs/devops/04-release.md:71` | Se fija `VITE_APP_VERSION` | Nadie lo consume | REV-15 |
| `docs/devops/02-ci-cd.md` (gates) | `verify:build` valida los gates del artefacto | Canonical circular y sin validar la `action` del formulario | **REV-04** |
| `docs/requirements/03-historias.md:413-416` (US-12) | Consentimiento no preseleccionado y bloqueo | Implementado (checkbox vacío + validación cliente/servidor) | OK |
| `docs/requirements/03-historias.md:239-245` (US-07) | Validación servidor, `aria-describedby`, foco al primer error | Implementado (salvo `serviceId`, REV-10) | OK |

> El contenido `[PENDIENTE]` (34 marcadores en 4 HTML), `noindex` global y las cuentas/DNS sin crear **no se tratan como defectos de código**: son condiciones de release ya documentadas en la checklist y en `docs/requirements/05-preguntas.md` (P-01, P-02, D-22).

---

## 9. Preguntas abiertas y supuestos

1. **Supuesto:** no pude ejecutar Git ni tests (shell denegada). La revisión es por lectura; los resultados de `npm run ci`, 189 tests, Lighthouse 1.00 y smoke los tomo como evidencia declarada por `lead`/`qa`/`devops`, no reproducida.
2. **Supuesto:** el comportamiento de Vercel al desplegar `api/*.test.ts` como funciones se deduce de su convención (ignora `_*`), no lo verifiqué en un deploy real.
3. **Supuesto:** la autenticación del cron de Vercel (`Authorization: Bearer $CRON_SECRET`) es automática al definir `CRON_SECRET` en el proyecto; está documentado pero no ejecutado.
4. **Pregunta para `producto`/autor:** ¿el umbral de descarte `formElapsedMs < 2500` (contrato, D-16) es aceptable sabiendo que un usuario con autocompletado + pegado puede enviar en < 2,5 s y recibir un éxito falso? Hoy es contrato, no defecto.
5. **Pregunta para el autor:** ¿los proveedores (Vercel, Neon, Resend) implican transferencia internacional de datos que deba informarse en la política? Requiere criterio legal (ver `02-seguridad-privacidad.md`).
6. **Docs en edición concurrente:** `docs/devops/` cambió durante la revisión; si el `lead` vuelve a tocarlo, conviene re-verificar la tabla de §8.

---

## 10. Riesgos residuales y no verificados

- **SQL contra Postgres real** (REV-21): el esquema, el índice parcial y el `upsert` no se han ejecutado contra Neon; el primer `db:migrate` será la primera prueba.
- **Hostinger/LiteSpeed:** que `Header always` se aplique también a `ErrorDocument 404`, que el 301 de barra final no rompa assets y que `mod_headers`/`mod_setenvif` estén disponibles son supuestos que solo se confirman en producción (la checklist lo cubre).
- **Lighthouse 100 declarado** sin artefacto reproducible en el repo; el gate de accesibilidad automatizado no existe (REV-12).
- **Correo:** el rebote y la reputación de dominio (SPF/DKIM/DMARC) no se pueden validar desde el código; `reply_to` correcto y fallo de correo sin pérdida sí están implementados y probados.
- **`npm audit`** es advisory en CI (D-26); el riesgo de dependencia vulnerable se mitiga solo en la checklist de release.
- **Duplicado de correo en el cron:** si el envío tiene éxito y falla el `UPDATE notified_at`, la fila sigue pendiente y el cron reenviará el correo en la siguiente pasada (mensaje no se pierde). Aceptable, pero conviene saberlo.

---

## 11. Recomendación de siguiente paso para el `lead`

1. Asignar a `frontend` **REV-01** (clave estable + `AbortController` + botón reintentar) y **REV-02** (foco al `h1` en `RootLayout`), con tests.
2. Asignar a `backend` **REV-03** (deadline por consulta) y el catch-all **REV-05**.
3. Asignar a `devops`/`frontend` **REV-04** (fallar el build sin dominio/API de producción; validar la `action`), **REV-06** (caché de fuentes) y **REV-07** (`.vercelignore`), y borrar `scripts/release-htaccess.mjs` (deuda ya reportada por `devops`).
4. Planificar en el siguiente ciclo los minors de accesibilidad (REV-09, REV-10, REV-11, REV-12) y privacidad (REV-08, REV-29, REV-30; ver `02-seguridad-privacidad.md`).
5. Antes del primer release real: ejecutar `db:migrate`/`db:status` contra una rama Neon (REV-21) y el smoke de formulario sin JS y con doble envío (checklist J).

---

## 12. Veredicto

**CAMBIOS REQUERIDOS.**

- **Bloqueantes:** ninguno.
- **Majors que deben corregirse antes de aprobar:** REV-01 (idempotencia/timeout de cliente), REV-02 (foco en cambio de ruta), REV-03 (presupuesto de 10 s), REV-04 (gates de dominio/endpoint de producción).
- **Minors/nits:** pueden resolverse en el mismo ciclo o quedar como deuda trazada, salvo REV-06/REV-07 (configuración de producción), REV-09/REV-10/REV-11 (accesibilidad del formulario) y REV-08/REV-29/REV-30 (privacidad), que conviene cerrar antes del release público.

Con esos cuatro majors corregidos y los minors de accesibilidad y configuración cerrados, el trabajo estaría en condiciones de pasar a **APROBADO CON OBSERVACIONES**.
