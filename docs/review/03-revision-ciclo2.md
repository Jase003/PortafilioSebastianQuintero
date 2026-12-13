# 03 · Revisión independiente · Ciclo 2

**Producto:** Portafolio web profesional de Sebastián Quintero · **Rama:** `feat/portfolio-mvp`
**Delta revisado:** `0cd6074..HEAD` (16 commits, 65 archivos, +3 281 / −835)
**Revisor:** `revisor` · **Fecha:** 2026-12-13
**Entregables previos (intactos):** `01-revision-codigo.md`, `02-seguridad-privacidad.md`.

---

## 1. Método y límites de esta revisión

- Revisé el delta commit a commit y el código completo de los archivos tocados (`api/`, `shared/`, `src/`, `scripts/`, `deploy/`, `.vercelignore`, `index.html`).
- **No pude ejecutar** `npm run ci`, `npm run smoke` ni `npx vitest run`: la sesión tiene denegada la shell salvo comandos Git de lectura. Tampoco existe `dist/` en el workspace (no hay artefacto que inspeccionar) y no hay un informe de `qa` o `devops` re-ejecutado sobre `HEAD` (el de `docs/qa/` y la checklist son de `0cd6074`).
- Por tanto, lo que sigue es verificación **por lectura** con los estados `RESUELTO / RESUELTO PARCIAL / PERSISTE / NO VERIFICABLE / ACEPTADO`. Lo que depende de ejecutar el build, el navegador o el despliegue se marca como **verificación pendiente**, no como defecto.
- No modifiqué nada fuera de `docs/review/`.

### Límites que condicionan el veredicto

| Verificación | Estado | Motivo |
|---|---|---|
| `npm run ci` (typecheck, lint, tests, build, verify) sobre `HEAD` | **No ejecutado** | shell denegada; sin evidencia nueva en el repo |
| `npm run smoke` sobre el artefacto nuevo | **No ejecutado** | no hay `dist/` ni servidor |
| Prerender SSG de las rutas `lazy` (contenido y metadatos) | **No verificado** | requiere build; `verify:build` lo cubriría (h1/title/description por página) |
| `vercel dev` / primera invocación del catch-all | **No verificado** | requiere desplegar; se razona sobre la precedencia documentada de Vercel |
| SQL contra Neon real | **No verificado** | sin cuentas (fuera de alcance, no es defecto de código) |
| Medición de Lighthouse/teclado/lector | **No verificado** | sin navegador con entrada; QA ya lo declaró no verificable |

---

## 2. Resultado del ciclo

De los **31 hallazgos** del ciclo 1: **22 resueltos**, **2 parciales** (REV-15 y REV-19), **7 persisten** (REV-21 como vacío de verificación aceptado y seis nits: REV-23…REV-28) y **0 regresiones funcionales** en los flujos críticos. La corrección es sólida: el deadline, el catch-all, el `.vercelignore`, el escape del JSON-LD y el refactor `shared` están bien ejecutados.

Introduje **1 major nuevo de accesibilidad** (regresión del estado 429), **5 minors** y varios nits/verificaciones. No hay bloqueantes de correctness/seguridad.

---

## 3. Estado de REV-01…REV-31

| ID | C1 | Estado C2 | Evidencia verificada | Nota |
|---|---|---|---|---|
| REV-01 | Major | **RESUELTO** | `src/lib/contact-client.ts:28-32,37-43,45-52,60`; `src/pages/contact/ContactPage.tsx:88,156,170,174`; `src/lib/contact-client.test.ts:47-64` | Clave estable por envío (`??=`, se reinicia tras éxito), `AbortController` 10 s y test de reutilización. Minor residual en REV2-06. |
| REV-02 | Major | **RESUELTO** | `src/layouts/RootLayout.tsx:8-23,29-30` | Foco a `<main tabIndex="-1">` + región `role="status"` que anuncia "Página cargada: {h1}". Es una alternativa válida al literal "foco al h1" del ADR-009; conviene reconciliar la redacción del ADR. El `document.title` depende de `Seo`/Helmet (no verificable sin navegador). |
| REV-03 | Major | **RESUELTO** | `api/_lib/deadline.ts:47-64`; `api/contact.ts:238,344,378,409-411,486-494`; `api/health.ts:33-37,61-68`; `api/cron/maintenance.ts:95-105,124-143`; tests `api/_lib/deadline.test.ts`, `api/contact.test.ts:432-482`, `api/health.test.ts:169-183`, `api/cron/maintenance.test.ts:220-221` | Cada dependencia se acota a `budgetFor(...)`; `DeadlineExceeded` → `503` con `Retry-After`. El correo se omite si no queda tiempo y el cron lo reintenta. Residuales en REV2-14. |
| REV-04 | Major | **RESUELTO** | `scripts/verify-build.ts:181-203` | En `STRICT_CONTENT=1` falla si `VITE_SITE_URL` es `example.com`/no https o si la `action` del formulario no es absoluta. El fallback a `example.com` en builds no estrictos sigue (correcto para CI), pero el release queda cubierto. |
| REV-05 | Minor | **RESUELTO** | `api/[...path].ts:43-68`; `api/[...path].test.ts:29-99` | `404 not_found` con sobre, `X-Request-Id`, `Vary`, CORS por lista blanca, `HEAD` sin cuerpo y sin registrar la ruta. Precedencia frente a `contact/health/cron` asumida (ver REV2-13). |
| REV-06 | Minor | **RESUELTO** | `deploy/.htaccess:76-85,130-131` | `/fonts/` ya no es `immutable`: `max-age=604800, must-revalidate`. Doc desfasada (REV2-11). |
| REV-07 | Minor | **RESUELTO** | `.vercelignore:1-20` | Tests y fuente del frontend excluidos del upload. Riesgo de preset en REV2-01; para las funciones no falta nada (`api/` y `shared/` incluidos). |
| REV-08 | Minor | **RESUELTO** | `src/content/privacy.ts:19-20,37` | Declara la huella HMAC de IP, su finalidad y el plazo de 1 h, coherente con `throttle.ts`. |
| REV-09 | Minor | **RESUELTO** | `src/pages/contact/ContactPage.tsx:211-220,223-239` | La cabecera con `<h1>` se mantiene; el panel de éxito es un `<h2>` enfocado. |
| REV-10 | Minor | **RESUELTO** | `ContactPage.tsx:398-427` | El error de `serviceId` se renderiza y resuelve el `aria-describedby`. El foco no lo incluye (`fieldOrder` en :30), pero el valor solo puede venir del `<select>`, así que el impacto es nulo. |
| REV-11 | Minor | **RESUELTO** | `ContactPage.tsx:246,249-254` | `aria-busy` en `<form>` y región `role="status"` "Enviando el mensaje…". No se añadió `readOnly` a los campos (el diseño lo pedía); sin impacto funcional. |
| REV-12 | Minor | **RESUELTO** | `src/pages/contact/ContactPage.a11y.test.tsx:1-31` | axe sobre el formulario (color-contrast desactivado en jsdom). Cubre el patrón; no cubre el resto de páginas. |
| REV-13 | Minor | **RESUELTO** | `scripts/verify-build.ts:155-173` | Escanea todo `dist` (`.html/.css/.js/.json`) con los patrones de secreto. |
| REV-14 | Minor | **RESUELTO** | `src/pages/home/HomePage.tsx:51` | "Hablemos" → `/contacto/?motivo=other`. |
| REV-15 | Minor | **RESUELTO PARCIAL** | `scripts/postbuild.ts:135-143`; `.env.example:4`; `docs/architecture/01-stack.md:298` | Se genera `dist/version.json` desde `package.json`. `VITE_APP_VERSION` sigue sin uso y la doc se contradice (REV2-08). |
| REV-16 | Minor | **RESUELTO** | `api/_lib/http.ts:57-85` | `x-real-ip` primero, `isIP` valida cada candidato y descarta valores falsos. Fuera de Vercel sigue siendo spoofable si el proxy no la sobrescribe (documentado). |
| REV-17 | Minor | **RESUELTO** | `api/_lib/email.ts:81-85`; `api/contact.test.ts:484-507` | Sin clave/remitente/destino devuelve `email_not_configured`, no llama al proveedor y la fila queda pendiente para el cron. No finge éxito. |
| REV-18 | Minor | **RESUELTO** | `scripts/postbuild.ts:49`; `scripts/verify-build.ts:175-179` | `titleByPath` incluye `/404/` y el gate exige "Página no encontrada". |
| REV-19 | Minor | **RESUELTO PARCIAL** | `src/content/route-meta.ts:56-61`; páginas con `getRouteMeta` (grep sin `routeMeta[`) | Índices mágicos eliminados. El nombre del sitio sigue duplicado: `Seo.tsx:21`, `ProjectDetailPage.tsx:41`, `NotFoundPage.tsx:9`, `ThanksPage.tsx:9`, `route-meta.ts:3`. |
| REV-20 | Minor | **RESUELTO** | `package.json` (sin `markdown-it` ni `@types/markdown-it`) | Dependencia eliminada; la prosa se documenta como texto plano. |
| REV-21 | Minor | **PERSISTE (aceptado)** | `api/_lib/testing.ts` (dobles) | El SQL real sigue sin ejecutarse en CI. Sin cuentas Neon es un vacío de verificación, no un defecto de código. |
| REV-22 | Minor | **RESUELTO** | `src/components/seo/JsonLd.tsx:2` | `JSON.stringify(...).replace(/</g, '\\u003c')`. |
| REV-23 | Nit | **PERSISTE** | `src/components/layout/Header.tsx:83`; `src/styles/tokens.css:25,44,63`; `src/components/ui/ProjectCard.tsx:38` | Sigue `backdrop:bg-black/50` con `--overlay-scrim` sin uso y chips con `border-line`. |
| REV-24 | Nit | **PERSISTE (parcial)** | `src/content/schema.ts:93`, `src/content/types.ts:1`, `src/styles/tokens.css:63`; `package.json:50` | `markdown-it` fuera, pero `pendingSchema`, `PENDING`, `--radius-card` y `critters` (deprecado) siguen sin uso. |
| REV-25 | Nit | **PERSISTE** | `public/site.webmanifest:8`; `index.html:7-8` | El HTML ya tiene `theme-color` claro/oscuro; el manifiesto sigue con `#880000`. |
| REV-26 | Nit | **PERSISTE** | `scripts/generate-sitemap.ts:10,44` | `lastmod` = fecha de build en todas las URLs. |
| REV-27 | Nit | **PERSISTE** | `api/_lib/http.ts:433` | `Origin: ""` sigue tratándose como ausente. No explotable desde navegadores. |
| REV-28 | Nit | **PERSISTE** | `src/components/ui/ProjectCard.tsx:26`; `src/pages/home/HomePage.tsx:86` | Tarjetas con `<h2>` bajo el `<h2>` de sección en el inicio. |
| REV-29 | Minor | **RESUELTO (código) / habilitación pendiente** | `api/_lib/config.ts:81-86,103,119`; `api/contact.ts:298-312`; `api/contact.test.ts:381-430` | Comparación opcional con `POLICY_VERSION`; 422 `policyVersion/invalid_value`; valor mal formado → `503`. **No aparece en `.env.example` ni en la lista de 10 variables del release** (REV2-04). |
| REV-30 | Minor | **RESUELTO** | `src/content/privacy.ts:39-43` | Sección "Proveedores y transferencia internacional" con países y base. Requiere revisión legal final (observación, no defecto). |
| REV-31 | Minor | **RESUELTO** | `api/health.ts:26-37,77-109,117-118`; `api/_lib/throttle.ts:26-27,42-46,165-183`; tests `api/health.test.ts:116-167`, `api/_lib/throttle.test.ts:171-203` | Bucket `health:ip:*` 60/min separado del formulario, fail-open. Introduce deriva de contrato (REV2-03). |

---

## 4. Regresiones y hallazgos nuevos

### REV2-02 · Major (accesibilidad) · La cuenta atrás del 429 se anuncia cada segundo y falta el aviso de rehabilitación

**Archivo:línea:** `src/pages/contact/ContactPage.tsx:249-254` (región `role="status"` sr-only) y `:256-271` (alerta `role="alert"` con `Espera {retrySeconds} s` y botón `Reintentar en {retrySeconds} s`).

**Qué está mal y por qué importa**
`retrySeconds` se decrementa cada segundo (`:103-109`) y su valor se interpola en **dos regiones vivas**: una `role="status"` (`aria-live="polite"`) y una `role="alert"` (assertive). En un 429 de 42 s, un lector de pantalla recibe un anuncio **cada segundo durante 42 s** (y el `alert` es assertivo, interrumpiendo). El diseño lo prohíbe explícitamente: "La cuenta atrás es visual; **no** se anuncia cada segundo. Solo el mensaje inicial (`role="alert"`) y el aviso final (`role="status"`)" (`docs/design/04-formulario-y-estados.md:246`). Además, al llegar a cero no se emite el aviso final previsto ("Ya puedes volver a enviar el mensaje") porque `retrySeconds === 0` no cambia `hasServerError` (`:205`) ni escribe texto en la región de estado. Es una regresión introducida al corregir QA-007 y afecta a NFR-02/WCAG 2.2 AA (intención de 2.2.2/4.1.3).

**Corrección sugerida**
Sacar la cuenta atrás de las regiones vivas (texto visual sin `role`), anunciar una sola vez al entrar en `throttled` y una sola vez al rehabilitar (por ejemplo, un estado `retryReady` que escriba el aviso final en `role="status"` y limpie `serverCode`).

**Cómo verificarlo**
Simular 429 con `retryAfterSeconds: 5`, inspeccionar que el texto de las regiones `role="status"/"alert"` **no** cambia cada segundo y que al llegar a 0 aparece el mensaje de rehabilitación una única vez; probar con NVDA/VoiceOver.

---

### REV2-01 · Minor (riesgo de despliegue) · `.vercelignore` asume que el proyecto de Vercel no compila el frontend

**Archivo:línea:** `.vercelignore:3-7` (excluye `src/`, `public/`, `scripts/`), `package.json:11-12` (`build` + `postbuild`), `vercel.json:1-30` (sin `framework`/`buildCommand`), `docs/devops/01-infraestructura.md:188-190`.

**Qué está mal y por qué importa**
Las funciones solo necesitan `api/`, `shared/` y `package.json` (todos incluidos), así que el deploy de funciones está bien. El riesgo es que el proyecto de Vercel use el preset **Vite** detectado por dependencias: ejecutaría `npm run build`, que necesita `src/` y `scripts/` (excluidos) y fallaría. La mitigación existe, pero vive solo en el panel ("Framework Preset: Other", "Build Command … `[PENDIENTE]` confirmar en el primer deploy", `01-infraestructura.md:188-189`), no en el repositorio.

**Corrección sugerida**
Fijar en `vercel.json` el comportamiento (framework/"Other" y build command vacío según el esquema soportado) o documentar el valor exacto que debe quedar en el panel y verificarlo en el primer `vercel deploy`.

**Cómo verificarlo**
Primer deploy (o `vercel build`) sin preset Vite: la función se publica y no intenta compilar el frontend. Si se activa el preset Vite, el build falla por `src/`/`scripts/` ausentes.

---

### REV2-03 · Minor (contrato) · `/api/health` puede devolver 429/403 no documentados

**Archivo:línea:** `api/health.ts:84-99,117-118`; contrato `docs/architecture/03-contratos-api.md:34-35,361-383`.

**Qué está mal y por qué importa**
El contrato declara para `GET/HEAD /api/health` solo `200` y `503`. Con el nuevo rate limit, un pico de más de 60 comprobaciones/min desde una IP recibe `429 rate_limited` (y un origen no permitido, `403`). Un monitor que trate cualquier no-200 como caída generaría una falsa alarma; además el OpenAPI queda incompleto.

**Corrección sugerida**
Añadir `429` (y el `403` de origen, ya presente en el comportamiento) a la matriz/OpenAPI de health, o devolver `503` con `Retry-After` si se prefiere no ampliar códigos.

**Cómo verificarlo**
61 `GET /api/health` en un minuto desde la misma IP → `429` con `Retry-After` y cuerpo del catálogo.

---

### REV2-04 · Minor (configuración/privacidad) · `POLICY_VERSION` no está en `.env.example` ni en la lista de variables del release

**Archivo:línea:** `api/_lib/config.ts:81-86`; `.env.example:6-16`; `docs/devops/01-infraestructura.md:288-301` (10 variables); `docs/devops/05-checklist-release.md:131`.

**Qué está mal y por qué importa**
La comprobación de la versión de la política (REV-29) es opcional y **por defecto queda desactivada**. El operador que sigue `.env.example` y la lista de 10 variables no la activará, con lo que la evidencia del consentimiento sigue dependiendo de lo que declare el cliente. Si se activa con un valor distinto al que publica el frontend, **todos** los envíos reciben 422 (bloqueo total del formulario) y el health no lo refleja.

**Corrección sugerida**
Añadir `POLICY_VERSION` a `.env.example` y a la lista de variables del release, con la nota de que debe coincidir con `privacyPolicy.version`; opcionalmente exponer un booleano en `/api/health`.

**Cómo verificarlo**
Release con `POLICY_VERSION` igual a `privacyPolicy.version` → 200; con una fecha distinta → 422 `policyVersion/invalid_value` y log `outcome: policy_version`.

---

### REV2-05 · Minor (UX) · Un desajuste de `policyVersion` produce una alerta genérica sin campo accionable

**Archivo:línea:** `src/pages/contact/ContactPage.tsx:202,205,256-261`.

**Qué está mal y por qué importa**
El servidor devuelve `422` con `field: "policyVersion"`, pero `summaryErrors` filtra `policyVersion` y `hasServerError` muestra `messageForCode('validation_error')` = "Revisa los campos marcados." El campo es un `<input type="hidden">` (`:475`), así que el usuario no puede corregir nada y no entiende el bloqueo. Solo ocurre si el frontend y el `POLICY_VERSION` del API divergen (despliegue desacompasado).

**Corrección sugerida**
Mapear `policyVersion` a un mensaje propio ("La política cambió; recarga la página") y ofrecer recarga, o no filtrarlo del resumen.

**Cómo verificarlo**
Forzar `POLICY_VERSION` distinto y enviar; comprobar el texto de la alerta.

---

### REV2-06 · Nit · `SubmitOptions.signal` anula el timeout de 10 s y no hay test del abort

**Archivo:línea:** `src/lib/contact-client.ts:31,50-52`.

**Qué/por qué:** si un llamador pasa `signal`, se ignora el `controller` interno y deja de aplicarse el límite de 10 s. Hoy `ContactPage` no pasa señal, así que no hay impacto; el test (`contact-client.test.ts`) cubre la clave estable pero no el abort. **Solución:** combinar señales (`AbortSignal.any`) o eliminar la opción; añadir un test con temporizadores falsos. **Verificación:** test que aborta a los 10 s y comprueba `code: 'request_timeout'`.

### REV2-07 · Nit · `request_timeout` no tiene microcopy propio
**Archivo:línea:** `src/lib/contact-client.ts:92-97`; `src/lib/contact-validation.ts:73-78`.
**Qué/por qué:** un timeout cae en el mensaje genérico "No se pudo completar el envío…", no en el texto de red que pedía `04-formulario` §3.7. **Solución:** añadir `request_timeout` al mapa de microcopy. **Verificación:** simular abort y leer la alerta.

### REV2-08 · Nit · `VITE_APP_VERSION` sigue muerta y la documentación se contradice
**Archivo:línea:** `.env.example:4`; `.github/workflows/ci.yml:34`; `docs/devops/04-release.md:55,71`; `docs/architecture/01-stack.md:298`; `scripts/postbuild.ts:135-143`.
**Qué/por qué:** `version.json` se genera desde `package.json`, pero la variable se sigue declarando y la arquitectura dice que se estampa en `version.json`. Además `version.json` no se consume en el frontend. **Solución:** retirar `VITE_APP_VERSION` de ejemplo/CI/runbook y corregir la frase de arquitectura (o leer `version.json` en el pie). **Verificación:** `grep -r VITE_APP_VERSION src scripts` → sin usos.

### REV2-09 · Nit · El botón de cuenta atrás es un control muerto
**Archivo:línea:** `ContactPage.tsx:264-271`.
**Qué/por qué:** lleva `aria-disabled` y ningún `onClick`, por lo que se puede enfocar y pulsar sin efecto; es coherente con "ignorar activaciones", pero sobra como botón. **Solución:** texto en vez de botón o `disabled` visual con `aria-hidden` del control. **Verificación:** inspección + teclado.

### REV2-10 · Doc · Checklist de release desfasada respecto a `HEAD`
**Archivo:línea:** `docs/devops/05-checklist-release.md:17,22,60-63,68,91,131`.
**Qué/por qué:** afirma 189 tests / 15 archivos, 10 hashes, 95 KB de JS y 10 variables; tras este ciclo hay inspectores/tests nuevos, hashes distintos (≈3), presupuesto en revisión a 110 KB (`docs/architecture/01-stack.md:10`) y `POLICY_VERSION` fuera de la lista. No es un defecto de código: la checklist debe re-ejecutarse sobre `HEAD` con la evidencia real. **Acción:** `qa`/`devops` re-miden en el commit del release.

### REV2-11 · Doc · La infraestructura sigue describiendo `/fonts/*` como inmutable
**Archivo:línea:** `docs/devops/01-infraestructura.md:124` frente a `deploy/.htaccess:84-85,130-131`.
**Qué/por qué:** el código ya usa `must-revalidate`; la tabla dice "nombre con hash". **Acción:** corregir la fila.

### REV2-12 · Verificación pendiente · Rutas `lazy` y SSG
**Archivo:línea:** `src/routes.tsx:17-57`.
**Qué/por qué:** el patrón (`lazy: async () => ({ Component })`) coincide con el ejemplo documentado por `vite-react-ssg` (`node_modules/vite-react-ssg/README.md:103-111,176-203`) y sus `import()` son estáticos y detectables, por lo que se espera que el prerender espere el módulo. **No pude comprobarlo sin build**: si no lo hiciera, los HTML perderían contenido y metadatos y `verify:build` fallaría (h1 por página, title/description). **Acción:** `npm run build && npm run verify:build` y revisar que `dist/proyectos/index.html`, `/contacto/`, `/sobre-mi/`, `/servicios/` y `/privacidad/` contienen `<h1>` y textos.

### REV2-13 · Verificación pendiente · Precedencia del catch-all en Vercel
**Archivo:línea:** `api/[...path].ts`; `api/contact.ts`; `api/health.ts`; `api/cron/maintenance.ts`.
**Qué/por qué:** asumo la regla documentada de Vercel (ruta estática > dinámica > catch-all), por la que `/api/contact`, `/api/health` y `/api/cron/maintenance` siguen sirviéndose con sus handlers. Si la precedencia fuera la inversa, el catch-all rompería el formulario. **Acción:** primer deploy (o `vercel dev`) con `GET /api/health` y `POST /api/contact` comprobando que responden con sus esquemas, no con `404`.

### REV2-14 · Residual · El deadline no acota la lectura del cuerpo y el abort no garantiza cancelar la consulta
**Archivo:línea:** `api/contact.ts:226-238`; `api/_lib/db.ts:49-63`.
**Qué/por qué:** el presupuesto se asserta **después** de leer el cuerpo; un envío lento (slowloris) puede consumir el `maxDuration` antes de que el handler pueda devolver 503. Además, abortar el fetch del driver HTTP no garantiza que Postgres cancele la sentencia: una escritura podría commitear después del 503 (mitigado por la idempotencia en el reintento). **Solución:** leer el cuerpo con el `AbortSignal` del deadline y documentar el `statement_timeout` de rol (ya previsto en `api/README.md`). **Verificación:** prueba con cuerpo que gotea y con consulta lenta abortada.

### REV2-15 · Residual · El SQL real sigue sin prueba de integración
**Archivo:línea:** `api/_lib/testing.ts` (dobles); migraciones `db/migrations/0001_init.sql`.
**Qué/por qué:** sigue siendo la primera ejecución real del esquema y del `upsert` en Neon; el contrato permite dobles y no hay cuentas. **Acción:** `db:migrate`/`db:status` contra una rama Neon antes del release y un caso de doble envío con la misma clave.

---

## 5. Verificación específica solicitada

| Aspecto | Resultado |
|---|---|
| **Idempotencia y orden del throttle** | Sin regresión: `policy → idempotencia → throttle (gap→ip→email) → persist` (`api/contact.ts:298-374`); el lookup previo sigue evitando gastar cuota en un reintento (`:314-341`); el `INSERT … ON CONFLICT` y el índice parcial no cambian (`contact-service.ts:41-49`). La única diferencia es que un reintento con `policyVersion` desactualizado responde 422 antes de resolver el duplicado (caso de despliegue desacompasado, no de uso normal). |
| **CSP/hashes con menos scripts inline** | El mecanismo es genérico: `postbuild` calcula el conjunto único de hashes de todos los HTML y falla si no hay ninguno (`postbuild.ts:94-116`); `verify:build` recalcula cada `<script>` inline (excluye `src`, JSON-LD y `text/plain`) y exige su hash (`verify-build.ts:127-147`). Un número menor de scripts solo reduce hashes. No hay `unsafe-inline`. |
| **Rutas lazy y SSG** | Ver REV2-12. Sin build no se puede confirmar; el patrón es el documentado por la librería y los `getStaticPaths` siguen presentes (`routes.tsx:26`). |
| **`verify:build` con y sin `STRICT_CONTENT`** | Sin strict: valida metadatos/404/CSP/secretos y **no** exige dominio ni `action` (CI sigue verde con `example.com`). Con `STRICT_CONTENT=1`: exige URL https real y `action` absoluta (`verify-build.ts:181-203`) y comprueba `[PENDIENTE]` en inicio y contacto; el resto del contenido lo cubre `content:check` en modo estricto. Correcto; conviene que el runbook documente que el release **debe** construir con `STRICT_CONTENT=1`. |
| **Doble alerta** | Resuelto: solo se pinta la alerta global si no hay errores de resumen (`ContactPage.tsx:202-205,256,288`); los 422 muestran una única región `role="alert"`. |
| **Foco en éxito** | Resuelto: `<h1>` conservado y foco al `<h2>` del panel (`ContactPage.tsx:211-220,223-239,111-113`). |
| **`theme-switching` y reduced motion** | `applyTheme` añade la clase y la retira tras dos `requestAnimationFrame` (`theme.ts:27-41`); `base.css:13-19` anula transiciones con `!important`; `prefers-reduced-motion` sigue activo (`base.css:27-39`). No afecta a `scroll-behavior`. |
| **`version.json`** | Generado con `version` y `builtAt` (`postbuild.ts:135-143`); no lo consume nadie y `.htaccess` le aplica `must-revalidate` por `FilesMatch`. Ver REV2-08. |
| **`.vercelignore`** | Para las funciones no excluye nada necesario: `api/`, `shared/`, `package.json` y lockfile se suben; `_lib` no genera ruta y los `*.test.ts` quedan fuera. Riesgo solo si el preset compila el frontend (REV2-01). |
| **Catch-all** | No captura rutas válidas si se cumple la precedencia de Vercel (REV2-13). Maneja `GET/POST/OPTIONS/DELETE` con el sobre 404, `HEAD` sin cuerpo, CORS por lista blanca y 404 aun sin configuración (`[...path].ts:55-67`); no refleja la ruta ni la registra. |
| **Deadline** | Propaga `503` + `Retry-After` y no deja la notificación colgada (se omite y el cron la recoge). Residuales en REV2-14. Los tests cubren lookup lento, presupuesto agotado, health y cron. |
| **Validación de `POLICY_VERSION`** | Opcional, formato validado al arrancar (un valor mal formado es `ConfigError` → 503), comparación exacta tras el esquema y antes de la cuota, también en la rama urlencoded (`contact.ts:298-312`, tests `:381-430`). Habilitación/config en REV2-04 y UX en REV2-05. |

---

## 6. Auditoría de secretos y PII (delta)

- **Secretos:** sin cambios en `.gitignore`; `.env.example` solo cambió un comentario y mantiene placeholders. No hay valores reales en el delta. `verify:build` ahora escanea todo `dist` (HTML/CSS/JS/JSON) con `postgres://`, `sk_live_`, `re_` y `DATABASE_URL` (`verify-build.ts:155-173`).
- **PII en logs:** los nuevos eventos son `request.deadline_exceeded` (status/errorCode), `contact.rejected` con `outcome: policy_version` + `field: policyVersion` y `cron.*` con contadores. Sin nombre, email, mensaje, IP ni path. El catch-all no registra la ruta (`[...path].ts:60-65`; test `[...path].test.ts:93-99`).
- **PII almacenada:** sin cambios en `contact_messages`; el throttle sigue con HMAC de IP y SHA-256 de email. La política ahora declara la huella HMAC y la transferencia internacional (`privacy.ts:19-20,37,39-43`).
- **Artefacto:** no hay `dist/` en el workspace, así que no pude verificar el bundle; `verify:build` cubre el escaneo cuando se ejecute.
- **Docs:** sin secretos; `resumen.md` solo nombra variables.

---

## 7. Lo que está bien (delta)

- **Deadline como abstracción testeada** (`deadline.ts` + 6 tests) aplicada a los tres handlers, con `503` controlado y correo diferido al cron. Es la corrección más delicada del ciclo y está bien hecha.
- **Catch-all del contrato** con sobre, cabeceras, CORS, `HEAD`, 404 aun sin configuración y tests que impiden filtrar la ruta.
- **Clave de idempotencia estable** en un `ref`, reiniciada solo tras éxito, con `AbortController` y test de reutilización.
- **Accesibilidad del formulario**: una sola alerta, `aria-required`, `aria-busy`, región de estado, éxito con `<h1>` conservado, honeypot fuera de pantalla, microcopy por campo, `serviceId` visible y axe en CI.
- **Foco y anuncio al cambiar de ruta** con región `role="status"` y skip del primer render (no roba el foco al cargar).
- **Tema**: cambio sin transiciones transitorias y `theme-color` claro/oscuro.
- **Build**: `shared/contact-constants.ts` sin zod (el navegador ya no lo arrastra), rutas `lazy`, `manualChunks`, `version.json`, `verify:build` estricto para dominio/`action`, escaneo completo de secretos, título del 404 y JSON-LD escapado.
- **Higiene de entrega**: `.vercelignore`, `release-htaccess.mjs` convertido en fallo explícito, fuentes con caché correcta, `markdown-it` fuera y `smoke` que ya no acepta un health ajeno.

---

## 8. Veredicto

**CAMBIOS REQUERIDOS** — 0 bloqueantes, **1 major**, 5 minors nuevos, 4 nits, 2 desfases documentales y 4 verificaciones/residuales.

- **Major restante:** **REV2-02** (la cuenta atrás del 429 se anuncia cada segundo en `role=status` y `role=alert`, y falta el aviso de rehabilitación; incumple `04-formulario-y-estados.md:246` y degrada la experiencia con lector de pantalla). Es una corrección pequeña y localizada.
- **Majors del ciclo 1:** los cuatro (REV-01…REV-04) están **resueltos**.
- **Minors nuevos:** REV2-01 (preset de Vercel), REV2-03 (429 de health fuera del contrato), REV2-04 (`POLICY_VERSION` sin documentar en la configuración del release), REV2-05 (alerta genérica por `policyVersion`), y REV2-10/11 (checklist e infra desfasadas).
- **Antes de aprobar**, el `lead` debe: (1) corregir REV2-02; (2) ejecutar `npm run ci` y `npm run smoke` **sobre `HEAD`** y confirmar 9 páginas prerenderizadas con contenido y metadatos (REV2-12); (3) añadir `POLICY_VERSION` a `.env.example`/checklist o documentar explícitamente que se deja desactivado; (4) fijar/verificar el preset de Vercel antes del primer deploy del API (REV2-01, REV2-13).
- Con eso cerrado, el trabajo pasa a **APROBADO CON OBSERVACIONES**: no encontré regresiones de correctness, seguridad ni pérdida de datos en el flujo de contacto, y las correcciones mantienen las garantías del contrato.

---

## 9. Archivos

- **Creado:** `docs/review/03-revision-ciclo2.md` (este informe).
- **Sin cambios:** `docs/review/01-revision-codigo.md`, `docs/review/02-seguridad-privacidad.md`.
- **No modifiqué** `src/`, `api/`, `shared/`, `scripts/`, `deploy/`, `.github/`, `vercel.json` ni documentación de otros roles.
