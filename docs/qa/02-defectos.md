# QA · Defectos

**Rama:** `feat/portfolio-mvp` · **Commit verificado:** `0cd6074` · **Fecha:** 2026-12-13
**Base de criterios:** `docs/requirements/03-historias.md`, `docs/architecture/03-contratos-api.md`, `docs/design/04-formulario-y-estados.md`, `docs/design/05-accesibilidad.md`, `docs/devops/05-checklist-release.md`.
**Resumen:** 1 alto · 12 medios · 10 bajos · 0 bloqueantes. Las condiciones de release (contenido `[PENDIENTE]`, dominio y cuentas) están en `01-informe-qa.md` §8 y **no** se cuentan como defectos.

| ID | Severidad | Título | Criterio afectado |
|---|---|---|---|
| QA-001 | **High** | El cliente de contacto no tiene timeout de 10 s ni reutiliza `Idempotency-Key` en reintentos | US-07 · contrato §7.1/§7.2 |
| QA-002 | Medium | El artefacto publica `action="/api/contact"` (relativa); el build no exige `VITE_API_BASE_URL` | US-07 · A11Y-FRM-13 · contrato §8 |
| QA-003 | Medium | Honeypot oculto con `display:none` (prohibido por la especificación) | US-07 · `04-formulario` §1.3 |
| QA-004 | Medium | Dos regiones `role="alert"` simultáneas en un `422` | A11Y-FRM-05/11 · `04-formulario` §8 |
| QA-005 | Medium | Microcopy de error genérico, no coincide con el catálogo de diseño | A11Y-FRM-08 · `04-formulario` §3 · gate a11y #7 |
| QA-006 | Medium | Estado "enviando" sin `role="status"`, `aria-busy` ni campos `readonly` | A11Y-FRM-11 · `04-formulario` §5 |
| QA-007 | Medium | `429` sin cuenta atrás en el botón, sin microcopy del catálogo y sin aviso de rehabilitación | `04-formulario` §5 |
| QA-008 | Medium | `5xx`/error de red sin canal alternativo real (`mailto`) ni "Reintentar"; el fallo de red se presenta como `503` | US-11 · `04-formulario` §3.7 |
| QA-009 | Medium | El estado de éxito elimina el `<h1>` y no muestra nombre, fecha ni aviso de duplicado | US-10/A11Y-STR-03 · `04-formulario` §6.1 |
| QA-010 | Medium | El cambio de tema anima colores: el texto de la nav queda ilegible ~150 ms | A11Y-MOT-04 · `01-sistema-visual` §10 |
| QA-011 | Medium | Presupuesto de JS incumplido: 141 KB gzip frente a 95 KB | `05-checklist-release.md` §5 (C · Artefacto) · NFR-01 |
| QA-012 | Medium | Dependencias con vulnerabilidades: 3 high y 2 critical | NFR-04 |
| QA-013 | Medium | `npm run smoke` da `api/health → 200` contra un servicio ajeno en `:3000` | Gate de release (smoke) |
| QA-014 | Low | Campos obligatorios sin `aria-required` | A11Y-FRM-02 |
| QA-015 | Low | "Motivo" es un `<select>` en lugar de `fieldset` + 3 radios | `04-formulario` §1.1 · A11Y-KBD-07 |
| QA-016 | Low | La cabecera de escritorio no ofrece descarga de CV | US-02 |
| QA-017 | Low | Enlaces "Ver caso de estudio" sin nombre accesible distinguible | A11Y-IMG-04 |
| QA-018 | Low | Varios objetivos táctiles por debajo del objetivo de diseño (44 px) | A11Y-TGT-01/04/05 |
| QA-019 | Low | El campo con error no añade icono ni borde de 2 px | A11Y-CON-05 · `04-formulario` §9 |
| QA-020 | Low | JSON-LD `Person` sin `image` y con `sameAs` vacío | US-10 |
| QA-021 | Low | El retrato de "Sobre mí" es un placeholder sin `<img alt>` | US-05 · A11Y-IMG-01 |
| QA-022 | Low | `?motivo`/`?servicio` no se limpian de la URL tras aplicarse | `04-formulario` §10 |
| QA-023 | Low | Falta el `theme-color` para tema oscuro | `01-sistema-visual` §3.6 |

---

## QA-001 · Cliente de contacto sin timeout y sin idempotencia reutilizable

- **Severidad:** High
- **Criterio afectado:** US-07 ("doble envío no duplica", "no se pierde el mensaje"), `03-contratos-api.md` §7.1 (misma `Idempotency-Key` en reintentos) y §7.2 (`AbortController` a 10 s).
- **Pasos:**
  1. Abrir `/contacto/`, completar el formulario con datos válidos.
  2. Simular un fallo de red en la primera petición y volver a enviar.
  3. Observar las cabeceras `Idempotency-Key` de ambas peticiones.
  4. Simular una petición que nunca responde.
- **Esperado:** una clave por envío, generada al montar el formulario y reutilizada en el reintento; a los 10 s, `AbortController` corta y muestra el estado `failed` con "Reintentar".
- **Actual (medido):** `submitContact()` llama a `idempotencyKey()` en cada invocación (`src/lib/contact-client.ts`), así que el reintento produce `key A` y `key B` (**verificado en navegador**: `keysEqual: false`). No existe `AbortController` ni `signal`; con una petición colgada el botón queda en "Enviando…" con `aria-disabled="true"` de forma indefinida.
- **Riesgo:** si el primer envío llegó al servidor y la respuesta se perdió, el reintento crea un **mensaje duplicado** (el índice único no ayuda porque la clave cambió) y el visitante puede quedar bloqueado sin salida.
- **Archivo sospechoso:** `src/lib/contact-client.ts` (función `idempotencyKey` invocada dentro de `submitContact`; ausencia de `AbortController`).
- **Evidencia:** E9 de `01-informe-qa.md` (reintento tras fallo de red con dos claves distintas).

---

## QA-002 · `action` relativa en el artefacto y build sin guardia de configuración

- **Severidad:** Medium
- **Criterio afectado:** US-07 "validación del servidor con JS desactivado", A11Y-FRM-13, contrato §8 (`action` absoluta `https://api.[DOMINIO]/api/contact`).
- **Pasos:** `npm run build` sin `VITE_API_BASE_URL` → inspeccionar `dist/contacto/index.html` → `<form method="post" action="/api/contact">`.
- **Esperado:** el formulario prerenderizado apunta al origen del API; si la variable falta, el build falla (o `verify:build` lo detecta).
- **Actual:** `action="/api/contact"` (relativa). En Hostinger (solo estáticos) el envío sin JS acaba en 404. `verify:build` no comprueba el `action` y `npm run ci` pasa igualmente. El mismo valor afecta a la petición `fetch`, así que el fallo se produce también con JS hasta que el release configure la variable.
- **Nota:** con `VITE_API_BASE_URL` definida el comportamiento es correcto; por eso se clasifica como riesgo de configuración + falta de guardia, no como bloqueante. Está en las condiciones de release (`01-informe-qa.md` §8.3).
- **Archivo sospechoso:** `src/pages/contact/ContactPage.tsx` (`action`), `scripts/verify-build.ts` (sin verificación), `.env.example`.
- **Evidencia:** E4/E14 y lectura del HTML compilado.

---

## QA-003 · Honeypot oculto con `display:none`

- **Severidad:** Medium
- **Criterio afectado:** `04-formulario-y-estados.md` §1.3 ("Prohibido `display:none`/`visibility:hidden`"); efectividad del antispam (US-07).
- **Pasos:** Abrir `/contacto/` → inspeccionar el contenedor del campo `website`.
- **Esperado:** ocultación por recorte (`position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%)`), de modo que los bots que rellenan campos "invisibles" sí lo completen.
- **Actual:** `<div class="hidden" aria-hidden="true">` → `display:none` (`getComputedStyle(...).display === 'none'` verificado en navegador). Muchos bots omiten los campos con `display:none`, con lo que el control pierde su función; el resto de defensas (tiempo mínimo y rate limit) siguen activas en servidor.
- **Archivo sospechoso:** `src/pages/contact/ContactPage.tsx` (contenedor del honeypot).
- **Evidencia:** medición en navegador (`honeypotDisplay: "none"`) y E10 (el servidor sí descarta correctamente si llega relleno).

---

## QA-004 · Dos `role="alert"` simultáneas en un `422`

- **Severidad:** Medium
- **Criterio afectado:** A11Y-FRM-05/FRM-11, `04-formulario` §8 ("máximo una región `alert` activa a la vez").
- **Pasos:** Enviar el formulario vacío o provocar un `422` con `fetch` simulado.
- **Esperado:** una única alerta (resumen) que se anuncia una vez.
- **Actual:** se renderizan dos: "Revisa los campos marcados." (alerta global por `serverCode`) y "Revisa 2 campos antes de enviar: …" (resumen). Con lector de pantalla se produce doble anuncio y ruido.
- **Archivo sospechoso:** `src/pages/contact/ContactPage.tsx` (bloque de alerta global + bloque de resumen).
- **Evidencia:** E9 (`alerts: ["Revisa los campos marcados.", "Revisa 2 campos antes de enviar: …"]`).

---

## QA-005 · Microcopy de error genérico

- **Severidad:** Medium
- **Criterio afectado:** `04-formulario` §3 (textos exactos por campo), A11Y-FRM-08 ("explica cómo corregir"), gate de accesibilidad #7 ("todo el microcopy coincide literalmente").
- **Pasos:** Enviar el formulario vacío; revisar los mensajes por campo.
- **Esperado:** "Escribe tu nombre.", "Escribe tu correo electrónico.", "Elige el motivo de tu mensaje.", "Escribe tu mensaje.", "Marca esta casilla para que podamos tratar tus datos y responderte."
- **Actual:** "Este campo es obligatorio." para nombre, correo, motivo y mensaje; "Marca la casilla para continuar." para consentimiento. Varios códigos específicos también difieren del catálogo (p. ej. `email:invalid_format` = "El correo no tiene un formato válido." frente a "Escribe un correo válido, por ejemplo nombre@dominio.com."; `reason` sin mensaje propio para `required`).
- **Archivo sospechoso:** `shared/contact-contract.ts` (`FIELD_ERROR_MESSAGES`, `SPECIFIC_FIELD_MESSAGES`).
- **Evidencia:** E9 (textos exactos capturados en el resumen y bajo cada campo).

---

## QA-006 · Estado "enviando" sin anuncio ni bloqueo semántico

- **Severidad:** Medium
- **Criterio afectado:** A11Y-FRM-11, `04-formulario` §5 (`role="status"` "Enviando mensaje…", `aria-busy="true"` en `<form>`, campos de texto `readonly`).
- **Pasos:** Enviar con `fetch` retrasado 600 ms y leer el DOM durante el envío.
- **Esperado:** `aria-busy="true"`, región `role="status"` con "Enviando mensaje…", campos de texto en `readonly` (no `disabled`).
- **Actual:** solo cambia la etiqueta del botón a "Enviando…"; `aria-busy` es `null`, no existe región `role="status"` y los campos permanecen editables (`readOnly: false`).
- **Archivo sospechoso:** `src/pages/contact/ContactPage.tsx`.
- **Evidencia:** E9 (`during: { busy: null, status: [], readonlyName: false }`).

---

## QA-007 · Respuesta `429` incompleta

- **Severidad:** Medium
- **Criterio afectado:** `04-formulario` §5 (estado `throttled`), US-07 ("mensaje de espera en lugar de error genérico").
- **Pasos:** Simular `429` con `retryAfterSeconds: 42`.
- **Esperado:** alerta "Recibí varios envíos seguidos. Espera 42 segundos antes de volver a intentarlo."; botón con `aria-disabled` y cuenta atrás visible ("Espera 00:42"); al llegar a cero, un `role="status"` con "Ya puedes volver a enviar el mensaje."
- **Actual:** alerta "Espera 42 s antes de volver a enviar."; el botón mantiene la etiqueta "Enviar mensaje" (sin cuenta atrás) y no se anuncia la rehabilitación. Sí se aplica `aria-disabled="true"` y se ignora la activación.
- **Archivo sospechoso:** `src/pages/contact/ContactPage.tsx`.
- **Evidencia:** E9.

---

## QA-008 · Sin canal alternativo ni reintento en `5xx`/red

- **Severidad:** Medium
- **Criterio afectado:** US-11 ("mensaje de error claro con un canal alternativo de contacto (email)"), `04-formulario` §3.7 y §5 (`failed`).
- **Pasos:** Simular `500` y, por separado, un fallo de red.
- **Esperado:** alerta con enlace `mailto:` visible al correo público y botón secundario "Reintentar" (misma `Idempotency-Key`); en red, el texto "No pudimos conectar con el servidor. Revisa tu conexión…".
- **Actual:** el texto remite a "el correo indicado en la política de privacidad" pero **no hay ningún `mailto:` en la página** (0 enlaces `mailto:` en el HTML; `profile.publicEmail` no existe en el modelo de contenido); no hay botón "Reintentar"; el error de red se presenta con el texto de `503` ("El formulario no está disponible ahora mismo…").
- **Archivo sospechoso:** `src/pages/contact/ContactPage.tsx`, `src/lib/contact-client.ts` (mapeo `catch → service_unavailable`), `src/content/profile.ts` / `types.ts` (sin `publicEmail`).
- **Evidencia:** E9 (`mailto: 0`, `alertText` con el texto de 503).

---

## QA-009 · El éxito elimina el `<h1>` y pierde datos de confirmación

- **Severidad:** Medium
- **Criterio afectado:** A11Y-STR-03 / US-10 (un `H1` por página), `04-formulario` §6.1 (nombre, fecha, correo y aviso de duplicado).
- **Pasos:** Enviar con `fetch` simulado `200` (`duplicate: true`) y leer el documento resultante.
- **Esperado:** se conserva la cabecera de la página (con `<h1>`) y el bloque de confirmación informa "Gracias, {nombre}. Recibí tu mensaje el {fecha} …", más "Ya tenía registrado este mismo mensaje…" si `duplicate`.
- **Actual:** el `<h1>` "Cuéntame qué necesitas" desaparece; el `role="status"` contiene H2 "Mensaje enviado" + un párrafo genérico; no se menciona el nombre, la fecha ni el duplicado (verificado: `h1Present: false`, `duplicateMentioned: false`).
- **Archivo sospechoso:** `src/pages/contact/ContactPage.tsx` (rama `status === 'success'`).
- **Evidencia:** E9.

---

## QA-010 · Transición de color al cambiar de tema

- **Severidad:** Medium
- **Criterio afectado:** A11Y-MOT-04 / `01-sistema-visual` §10 ("el cambio de tema es instantáneo, sin transición de color global"); contraste transitorio (1.4.3).
- **Pasos:** Cargar el inicio en tema claro y pulsar el control de tema; leer `color` de los enlaces de la nav de inmediato, a 50 ms y a 400 ms.
- **Esperado:** cambio instantáneo; el texto es legible en todo momento.
- **Actual:** los elementos con `transition-colors` (nav, botones, enlaces) interpolan durante 150 ms. Al pasar a oscuro, el enlace activo de la nav conserva `rgb(0,0,0)` sobre un fondo `#0A0A0A` (**contraste ≈1,05:1**) y a los 50 ms muestra `rgb(167,167,167)`.
- **Archivo sospechoso:** clases `transition-colors` en `src/components/layout/Header.tsx`, `ThemeToggle.tsx`, `ButtonLink.tsx`; `src/styles/base.css` no neutraliza transiciones en el cambio de tema.
- **Evidencia:** E8/E9 (medición `before / t0 / t50 / t400`).

---

## QA-011 · Presupuesto de JavaScript incumplido

- **Severidad:** Medium
- **Criterio afectado:** `05-checklist-release.md` §5 "JS inicial = 95 KB gzip"; NFR-01.
- **Pasos:** `npm run build` y medir gzip de `dist/assets/app-*.js` + `client-*.js`.
- **Esperado:** ≤ 95 KB gzip de JS inicial (objetivo del checklist).
- **Actual:** `app` 75,6 KB + `client` 65,4 KB = **141 KB gzip** (455 KB sin comprimir). CSS 6,3 KB (objetivo 20 KB ✔), HTML 3,7 KB, fuente 48,4 KB.
- **Causa probable:** `zod` y `react-router-dom` completos en el bundle de cliente; `vite-react-ssg` añade el segundo chunk.
- **Archivo sospechoso:** configuración de build (`vite.config.ts`) y dependencias de cliente.
- **Evidencia:** E13.

---

## QA-012 · Vulnerabilidades en dependencias

- **Severidad:** Medium
- **Criterio afectado:** NFR-04 ("dependencias auditadas"), checklist de release (job `audit`).
- **Pasos:** `npm audit`.
- **Esperado:** sin vulnerabilidades altas o críticas explotables en runtime; el resto evaluadas y documentadas.
- **Actual:** 12 hallazgos → **2 critical** (`vitest`/`tinypool`, solo desarrollo), **3 high** (`react-router` ReDoS GHSA-x8j4-g9rr-8j87 vía `react-router-dom@6.30.6`, `vite-imagetools`, `sharp`), 7 moderate (`vite-react-ssg`, `beasties`, `critters`, `css-select`, `css-what`, `@vitest/mocker`, `react-router-dom`).
- **Análisis de explotabilidad:** los críticos son de tooling de test; `sharp`/`vite-imagetools` son de build; el ReDoS de `react-router` requiere rutas controladas por el atacante y aquí las rutas son estáticas generadas en build, por lo que el riesgo práctico es bajo, pero el gate de auditoría queda en rojo.
- **Archivo sospechoso:** `package-lock.json` / `package.json`.
- **Evidencia:** E12.

---

## QA-013 · `smoke` valida `/api/health` de un servicio ajeno

- **Severidad:** Medium (calidad de la evidencia de release)
- **Criterio afectado:** gate de release ("smoke tests en verde"), `04-release.md` §8 (health con contrato `HealthData`).
- **Pasos:** Con el puerto `3000` ocupado por otro proyecto, ejecutar `npm run smoke`.
- **Esperado:** si el API propio no está levantado, el smoke lo declara no disponible; si responde, valida `ok/data/status/db/email/version`.
- **Actual:** `api/health → 200` sin comprobar el cuerpo. En esta máquina `:3000` responde `{"estado":"ok","servicio":"Farmanimal API"}` (otro producto), y el script lo da por bueno. Un release podría publicarse con el API caído y el smoke "en verde".
- **Archivo sospechoso:** `scripts/smoke.ts` (bloque final, líneas ~46-55).
- **Evidencia:** E3 + `Invoke-WebRequest http://localhost:3000/api/health`.

---

## QA-014 · Campos obligatorios sin `aria-required`

- **Severidad:** Low
- **Criterio afectado:** A11Y-FRM-02 (`required` + `aria-required="true"` + leyenda).
- **Pasos:** Inspeccionar `name`, `email`, `reason`, `message`, `consent` en `/contacto/`.
- **Esperado:** ambos atributos.
- **Actual:** `required` presente (5 campos), `aria-required` **0 ocurrencias** en el HTML compilado. La obligatoriedad se comunica además con "(obligatorio)" en la etiqueta, así que el impacto para el usuario es bajo.
- **Archivo sospechoso:** `src/pages/contact/ContactPage.tsx`.

---

## QA-015 · "Motivo" como `<select>` en lugar de grupo de radios

- **Severidad:** Low
- **Criterio afectado:** `04-formulario` §1.1 y §11 (3 radios en `fieldset` + `legend`), A11Y-KBD-07.
- **Pasos:** Inspeccionar el campo `reason`.
- **Esperado:** `fieldset` con leyenda "Motivo del mensaje" y 3 `input type="radio"` (`job`, `freelance`, `other`).
- **Actual:** `<select required>` con opción vacía "Selecciona una opción". Es accesible y operable con teclado, pero incumple el patrón especificado y el error del grupo se asocia al `select`, no al `fieldset`.
- **Archivo sospechoso:** `src/pages/contact/ContactPage.tsx`.

---

## QA-016 · La cabecera de escritorio no ofrece el CV

- **Severidad:** Low
- **Criterio afectado:** US-02 ("el encabezado muestra … y un enlace de descarga de CV").
- **Pasos:** A 1440 px, revisar los enlaces del `<header>`.
- **Esperado:** enlace de descarga de CV en la cabecera.
- **Actual:** 5 enlaces de navegación y el control de tema; el CV solo está en el menú móvil (`<dialog>`) y en el pie. En `/` y `/sobre-mi/` hay además un CTA propio.
- **Archivo sospechoso:** `src/components/layout/Header.tsx`.

---

## QA-017 · "Ver caso de estudio" sin nombre accesible distinguible

- **Severidad:** Low
- **Criterio afectado:** A11Y-IMG-04 (texto oculto "Ver caso de estudio: {título}").
- **Pasos:** Lista de enlaces del navegador en `/proyectos/`.
- **Esperado:** cada enlace se distingue por el título del proyecto.
- **Actual:** dos enlaces con el texto exacto "Ver caso de estudio" (uno por tarjeta); el contexto solo existe visualmente. El título de la tarjeta sí es un enlace con el nombre del proyecto, lo que mitiga el impacto.
- **Archivo sospechoso:** `src/components/ui/ProjectCard.tsx`.

---

## QA-018 · Objetivos táctiles por debajo del objetivo de diseño

- **Severidad:** Low
- **Criterio afectado:** A11Y-TGT-01/04/05 (24×24 mínimo, 44×44 objetivo).
- **Pasos:** Medir controles a 320 px y en escritorio.
- **Esperado (diseño):** control de tema, botón "Menú" y "Cerrar" de 44×44; casilla de consentimiento 24×24 real; botón de envío 56 px en móvil; enlaces sueltos ≥44 px.
- **Actual:** tema 40×40, "Menú" 64×40, "Cerrar" 40 px de alto, casilla 20×20 (con etiqueta clicable de 46 px), envío 44 px, enlaces de pie 17 px de alto. **WCAG 2.2 AA se cumple** (≥24 px o excepción de espaciado), pero no el objetivo de diseño.
- **Archivo sospechoso:** `src/components/layout/{Header,ThemeToggle}.tsx`, `src/pages/contact/ContactPage.tsx`, `src/components/layout/Footer.tsx`.

---

## QA-019 · El campo con error no cambia de borde ni muestra icono

- **Severidad:** Low
- **Criterio afectado:** A11Y-CON-05 y `04-formulario` §9 ("borde 2 px + fondo + icono `alert`").
- **Pasos:** Enviar el formulario vacío e inspeccionar el campo `#name`.
- **Esperado:** borde 2 px `--accent-text`, icono de alerta y mensaje.
- **Actual:** borde 1 px `--border-strong` sin cambios; solo aparece el mensaje en `--accent-text`. Hay texto (no depende solo del color), por eso el impacto es bajo, pero el estado no se distingue visualmente del campo en reposo.
- **Archivo sospechoso:** `src/pages/contact/ContactPage.tsx` (no aplica estilos por `aria-invalid`), `src/styles/base.css`.

---

## QA-020 · JSON-LD `Person` incompleto

- **Severidad:** Low
- **Criterio afectado:** US-10 ("JSON-LD de tipo Person con nombre, rol, imagen y perfiles enlazados (sameAs)").
- **Pasos:** Leer el `<script type="application/ld+json">` de `/`.
- **Esperado:** `name`, `jobTitle`, `image`, `sameAs` con perfiles.
- **Actual:** `{"@type":"Person","name","jobTitle","url","sameAs":[]}` — sin `image`; `sameAs` vacío porque `profile.links` está pendiente. La ausencia de `image` es de código; el contenido de `sameAs` es condición de release.
- **Archivo sospechoso:** `src/pages/home/HomePage.tsx` (objeto `person`).

---

## QA-021 · "Sobre mí" sin hueco de imagen con `alt`

- **Severidad:** Low
- **Criterio afectado:** US-05 ("la foto tiene texto alternativo descriptivo"), A11Y-IMG-01.
- **Pasos:** Abrir `/sobre-mi/`.
- **Esperado:** retrato con `alt` descriptivo (o placeholder de activo con `[PENDIENTE: descripción del activo]`).
- **Actual:** `<aside aria-label="Fotografía">` con un `<div>` que muestra `[PENDIENTE: fotografía]`; no existe `<img>`, así que no hay `alt` que verificar. El hueco reservado (aspect 4/5) evita CLS.
- **Archivo sospechoso:** `src/pages/about/AboutPage.tsx`.

---

## QA-022 · Los parámetros de preselección no se limpian

- **Severidad:** Low
- **Criterio afectado:** `04-formulario` §10 ("se limpian de la URL con `history.replaceState`").
- **Pasos:** Abrir `/contacto/?motivo=freelance&servicio=landing-page`.
- **Esperado:** preselección aplicada y URL sin parámetros.
- **Actual:** preselección correcta (motivo y servicio), pero la URL conserva los parámetros (recargar repite la preselección). Valores inválidos se ignoran sin error ✔.
- **Archivo sospechoso:** `src/pages/contact/ContactPage.tsx` (`useSearchParams`).

---

## QA-023 · Falta `theme-color` para tema oscuro

- **Severidad:** Low
- **Criterio afectado:** `01-sistema-visual` §3.6 (dos `<meta name="theme-color">` con `media="(prefers-color-scheme: …)"`).
- **Pasos:** Inspeccionar el `<head>` de cualquier página.
- **Esperado:** `#FFFFFF` para claro y `#0A0A0A` para oscuro.
- **Actual:** un único `<meta name="theme-color" content="#FFFFFF">`; con tema oscuro la barra del navegador móvil queda blanca.
- **Archivo sospechoso:** `index.html`.

---

## Observaciones (no son defectos)

| ID | Observación |
|---|---|
| O-01 | El hero cumple "dos CTA" ("Ver proyectos", "Hablemos") pero añade un tercer enlace de acción ("Descargar CV en PDF") en el mismo bloque. Si `producto` interpreta el criterio de forma literal, debería moverse fuera del grupo de CTA |
| O-02 | El enlace del pie dice "CV en PDF" y no "Descargar CV en PDF" (US-08 pide que se anuncie como "Descargar CV en PDF"); en inicio y sobre mí sí usa el texto completo |
| O-03 | El control de tema no tiene nombre accesible constante: alterna "Cambiar a tema oscuro"/"Cambiar a tema claro" (A11Y-THM-01 pide nombre constante "Tema oscuro" + `aria-pressed`). El estado sí se comunica correctamente |
| O-04 | No existe la familia de reserva "Inter Fallback" con `size-adjust`/`ascent-override` (`01-sistema-visual` §4.4). El CLS medido es 0 en localhost, pero la reserva ajustada reduce el riesgo en condiciones reales |
| O-05 | El menú móvil se usa hasta 768 px; el diseño lo fija hasta 1024 px (A11Y-STR-06/MENU-07). La navegación horizontal cabe sin desbordamiento a 768-1023 px |
| O-06 | Sin ayuda asociada (`aria-describedby`) en correo y consentimiento, y sin `autocomplete`/`inputmode` en los campos `reason` y `serviceId` (`04-formulario` §1.1–1.2) |
| O-07 | Detalles de composición: contenedor máximo 1024 px (diseño: 1200 px); en el inicio las tarjetas usan `<h2>` bajo un `<h2>` de sección; el resumen de errores usa `<p>` en lugar de `<h2 tabindex="-1">`; el `aria-current` de la miga de pan va en un `<span>`; `z-index: 100` fuera de la escala de tokens |

---

## Estado tras el ciclo 2 de regresión

**Commit verificado:** `dd81355` · **Fecha:** 2026-12-13 · **Informe:** [`03-regresion-ciclo2.md`](./03-regresion-ciclo2.md)
**Resumen:** 0 bloqueantes · 0 altos · **5 medios** · **7 bajos** + 4 hallazgos nuevos menores. Veredicto: **APROBADO CON OBSERVACIONES**.
Leyenda: **C** = corregido y verificado · **P** = persiste · **P\*** = persiste parcialmente (parte del criterio corregido) · **R** = regresión · **NV** = no verificable.

| ID | Sev. | Estado | Nota del ciclo 2 |
|---|---|---|---|
| QA-001 | High | **C** | Clave estable por envío + `AbortController` 10 s; reintento con la misma clave duplicado en API → `duplicate:true`, 1 fila |
| QA-002 | Medium | **C** (código) | Guardias de `STRICT_CONTENT=1` operativas; el artefacto por defecto sigue con `action` relativa hasta configurar `VITE_API_BASE_URL` (condición de release) |
| QA-003 | Medium | **C** | Honeypot fuera de pantalla; el diseño v1.1 admite la técnica |
| QA-004 | Medium | **C** | Una sola `role="alert"` en todos los estados medidos |
| QA-005 | Medium | **P\*** | 4 de 9 mensajes del catálogo coinciden literalmente; `reason`, `message`, `consent`, `email:invalid_format` y `name:invalid_characters` divergen; el resumen no usa `<h2>` + "Hay N campos…" |
| QA-006 | Medium | **P\*** | `aria-busy` y `role="status"` corregidos; los campos no pasan a `readonly` |
| QA-007 | Medium | **C** (comportamiento) **P\*** (texto) | Cuenta atrás, bloqueo y anuncio de rehabilitación funcionan; el microcopy no es el del catálogo y la cuenta atrás no va en el botón de envío |
| QA-008 | Medium | **P\*** | "Reintentar" añadido; **0 `mailto:`** y el error de red sigue usando el texto de `503` |
| QA-009 | Medium | **P\*** | `<h1>` conservado, nombre y aviso de duplicado; falta la fecha/hora (`<time>`) |
| QA-010 | Medium | **C** | `transition: none` durante el cambio de tema; color final inmediato en ambos sentidos |
| QA-011 | Medium | **C** | 105,58 KB gzip de JS inicial frente al presupuesto revisado de 110 KB; `zod` fuera de todos los chunks |
| QA-012 | Medium | **P** | `npm audit`: 12 hallazgos (3 high, 2 critical); riesgo real bajo y evaluado (rutas fijas, sin `useNavigate`/`redirect`, críticos en tooling) |
| QA-013 | Medium | **C** | `smoke` valida la forma de `health` y falla si el API responde con otro contrato |
| QA-014 | Low | **C** | `aria-required` en los 5 campos obligatorios |
| QA-015 | Low | **P** | "Motivo" sigue siendo `<select>` |
| QA-016 | Low | **C** | CV en la cabecera de escritorio |
| QA-017 | Low | **P** | "Ver caso de estudio" sin nombre accesible distinguible |
| QA-018 | Low | **P\*** | Tema, menú, casilla, CV y envío ≥ 24/44 px; enlaces del pie a 17 px |
| QA-019 | Low | **P\*** | Icono de alerta presente; el campo no cambia a borde 2 px |
| QA-020 | Low | **C** | JSON-LD con `image` y `<` escapado; `sameAs` queda por contenido |
| QA-021 | Low | **P** | Retrato sigue siendo `[PENDIENTE: fotografía]` sin `<img alt>` |
| QA-022 | Low | **P** | Los parámetros de preselección no se limpian de la URL |
| QA-023 | Low | **C** | Dos `theme-color` (claro/oscuro) |
| O-03 | Low | **C** | Etiqueta constante "Tema oscuro" + `aria-pressed` |
| QA-024 | Low | **Nuevo** | `role="status"` con `aria-live="assertive"` contradice la regla del diseño para el aviso de `429` |
| QA-025 | Low | **Nuevo** | Copy técnico visible: "Reintento con la misma clave de envío." |
| QA-026 | Low | **Nuevo** | El gate estricto solo busca `[PENDIENTE]` en `/` y `/contacto/`; los placeholders en JSX (`sobre-mi`, casos de estudio) no los detecta ningún gate |
| QA-027 | Low | **Nuevo** | La CSP deriva el host del API de `SITE_DOMAIN` y `verify:build` no lo contrasta con `VITE_API_BASE_URL` |

Los 23 defectos y 13 hallazgos de revisión se conservan arriba como histórico; este cuadro es el estado vigente.
