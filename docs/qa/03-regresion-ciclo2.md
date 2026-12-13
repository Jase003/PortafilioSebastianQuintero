# QA · Regresión del ciclo 2

**Producto:** Portafolio web profesional de Sebastián Quintero
**Rama:** `feat/portfolio-mvp` · **Commit verificado:** `dd81355` (`fix(a11y): keep theme toggle label constant and enrich success copy`)
**Fecha:** 2026-12-13 · **Autor:** `qa`
**Alcance:** verificación de los 23 defectos y 13 hallazgos de revisión declarados como corregidos, regresión de los casos de `01-informe-qa.md` §10, mediciones nuevas y búsqueda de regresiones.
**Documento anterior:** [`02-defectos.md`](./02-defectos.md) (estado de cada ID al final).

> **Nota de proceso.** Al comenzar esta regresión la rama estaba en `c87d99d` (CI inicial a las 03:16). Durante la ejecución entraron tres commits nuevos (`48b94fa`, `b52a075`, `dd81355`) que tocan `ContactPage`, `ThemeToggle`, `RootLayout`, `validate-content`, `postbuild`, `vite.config` y los documentos de diseño. **Todas las cifras de este informe se re-midieron sobre `dd81355`**: CI completo, artefacto reconstruido y batería de navegador repetida. La evidencia de la primera pasada se descartó cuando el código cambió.

---

## 1. Veredicto

**APROBADO CON OBSERVACIONES.**

- **Bloqueantes:** 0 · **Altos:** 0.
- **Medios restantes:** 5 (QA-005, QA-006, QA-007, QA-008, QA-009) — todos de **microcopy/estado**, ninguno rompe un flujo.
- **Bajos restantes:** 7 (QA-012, QA-015, QA-017, QA-018, QA-019, QA-021, QA-022) + 4 hallazgos nuevos menores.
- **Corregidos y verificados con evidencia:** QA-001 (el único alto) y 9 medios, más 11 de los 13 hallazgos de revisión.

El comportamiento crítico del formulario (idempotencia, timeout, estados accesibles, envío sin JS), los gates de build, el smoke test, la CSP, la accesibilidad y el rendimiento quedan verificados. Lo que impide el cierre limpio es el **catálogo de microcopy**, que el diseño declara vinculante y el gate de accesibilidad #7 exige literal, y la **ausencia del canal alternativo real** (`mailto`) que pide US-11.

**Condición de despliegue público:** sigue siendo el contenido (`63 [PENDIENTE]`), las cuentas/DNS y el rollback de §12. No hay defecto de código que impida un release a *staging* hoy.

---

## 2. Qué cambió desde el informe anterior

`git log --oneline 0cd6074..HEAD` (18 commits). Los relevantes para QA:

| Commit | Contenido |
|---|---|
| `c88d1d5` | Cliente de contacto: clave de idempotencia reutilizable, `AbortController` 10 s, estados accesibles |
| `39b708c` | Anuncio de cambio de ruta (`RootLayout`) y `theme-switching` |
| `d84695c` | Rutas divididas por chunk y `zod` fuera del bundle inicial |
| `0b208b9` | JSON-LD escapado + `image` en `Person` |
| `7794a38` | `verify:build` con action absoluta y escaneo de secretos en todo el artefacto |
| `c39f82b` | `.vercelignore`, caché segura de fuentes |
| `3c3cad0` | Política de privacidad: HMAC de IP y transferencia internacional |
| `a78e1ba` | `markdown-it` eliminado |
| `3ed6ac4` | `getRouteMeta` tipado |
| `ccfcc6f` | Test `axe` del formulario |
| `c87d99d` | `api/[...path].ts` (404 de contrato), deadlines, health endurecido |
| `48b94fa` | Checklist e infraestructura alineados con 110 KB y presupuestos del API |
| `b52a075` | Revisión independiente de ciclo 2 |
| `dd81355` | Etiqueta constante del tema, copia de éxito enriquecida, anuncio de 429 sin repetición por segundo |

---

## 3. Evidencia ejecutada (`dd81355`)

| # | Comando / método | Resultado real |
|---|---|---|
| E1 | `npm run ci` (typecheck → lint → content:check → test → build → sitemap → verify:build) | **Verde, exit 0**. `content:check OK — 2 proyectos, 4 servicios, 6 rutas`; **19 archivos de test / 235 tests pasados**; SSG de 10 documentos; `postbuild: .htaccess (dominio example.com, 3 hashes CSP)`, `version.json (0.1.0)`; `sitemap: 8 URLs`; `verify:build OK — 9 páginas` |
| E2 | `npm run serve:dist` | El puerto 4173 ya estaba ocupado por el servidor existente (PID 6132); sirve el `dist/` actual (`/version.json` → `builtAt` del build recién generado). No se levantó otro servidor |
| E3 | `npm run smoke` | **`smoke OK — 13 comprobaciones`**. `api/health` → **"omitido: en http://localhost:3000 responde otro servicio"** (`Farmanimal API`) |
| E4 | `API_BASE_URL=http://localhost:3000 npm run smoke` | **Falla** con `api/health: respuesta inesperada 200 ({"estado":"ok","servicio":"Farmanimal API"})` → el gate ya no acepta un servicio ajeno como propio |
| E5 | Arranque real del API con dobles (`api/_lib/testing.ts`) — 16 comprobaciones | **16/16 PASS**: doble envío con la misma clave → `duplicate:true`, mismo `submissionId`, **1 fila**; honeypot → `200` y **0 filas**; `422 validation_error` con `fields`; `429` con `Retry-After: 60`; rama sin JS → `303` a `/contacto/gracias/` y `422` HTML sin PII; deadline con BD lenta → `503` en **208 ms** con presupuesto de 200 ms; `health` con contrato (`status/db/email/version/checkedAt`), 61 peticiones → **1×429**, `HEAD` vacío; catch-all `404 not_found` con `requestId`; origen ajeno → `403`; `405` con `Allow: OPTIONS, POST`; preflight `204` con CORS eco |
| E6 | Chrome 152 headless (CDP) — formulario con `fetch` simulado | Vacío, `422`, `429` (42 s y 3 s), `500`, fallo de red, timeout 10 s, `200` y `200 duplicate`, doble envío, envío lento. Detalle en §6 y §7 |
| E7 | Chrome 152 — envío **sin JS** (bundle bloqueado, `form.submit()`) contra `action` absoluta y el API real en `:4010` | **`303` → `/contacto/gracias/`** ("Mensaje enviado", 1 fila persistida); nombre con `<` → **`422` HTML** (`<h1>Revisa los campos marcados.</h1>`, mensaje específico del campo, 0 PII, enlace "Volver al formulario") |
| E8 | `STRICT_CONTENT=1 npm run verify:build` (tres escenarios) | (a) sin `VITE_SITE_URL` → **3 problemas**: placeholder `example.com`, `action` relativa, `[PENDIENTE]`; (b) con `VITE_SITE_URL` real y artefacto con action relativa → **`action` relativa + `[PENDIENTE]`**; (c) artefacto **construido** con `VITE_SITE_URL=https://sebastianquintero.dev` y `VITE_API_BASE_URL=https://api.sebastianquintero.dev` → **1 solo problema: `[PENDIENTE]`** (el guard de action **pasa** con `action="https://api.sebastianquintero.dev/api/contact"`) |
| E9 | `STRICT_CONTENT=1 npm run content:check` | **Falla**: `quedan 2 bloques con [PENDIENTE]: projects[0], projects[1]` (mode estricto operativo) |
| E10 | Verificación de CSP y secretos sobre **todo** `dist/` | **3 hashes en `script-src`, 3 hashes únicos usados en 20 bloques `<script>` inline de 10 documentos, 0 sin cubrir**; sin `unsafe-inline` en `script-src` ni `style-src`; **0 hallazgos de secretos** en 31 archivos (patrones `postgres://`, `sk_live_`, `re_`, `neon.tech`, `DATABASE_URL=`, `RESEND_API_KEY=`, `IP_HASH_PEPPER=`, `CRON_SECRET=`, `Bearer`, JWT, clave privada) |
| E11 | axe-core 4.11 en Chrome 152, 9 rutas × 2 temas | **0 violaciones**; `color-contrast` queda en `incomplete` en `/`, `/proyectos/` y `/servicios/` (fondos con transparencia), cubierto por la medición manual E12 |
| E12 | Contraste calculado elemento a elemento, 9 rutas × 2 temas | **0 pares por debajo del umbral** (4,5:1 texto normal / 3:1 grande) |
| E13 | Reflow en 320/360/768/1024/1440 × 9 rutas | **0 desbordamientos** (`scrollWidth == clientWidth`); repetido en la build final: 25/25 combinaciones sin scroll horizontal |
| E14 | Consola y red por ruta (Chrome) | **0 errores** en las 9 rutas; el único registro es el 404 esperado de `/ruta-inexistente/` (`Failed to load resource: 404`), sin fallos de red |
| E15 | Métricas con throttling (Slow 4G: 1,6 Mbps / 150 ms RTT + CPU 4×), 3 pasadas por ruta | `/`: FCP y LCP **1088–1576 ms**, CLS **0,0027**, TBT **0–151 ms**; `/contacto/`: FCP y LCP **1220–1284 ms**, CLS **0,0008**, TBT **0–82 ms**. El servidor local no comprime: 417–439 KB de transferencia medida equivalen a ~163 KB con gzip |
| E16 | Teclado (CDP `Input.dispatchKeyEvent`) | Tab desde inicio: **primer foco = "Saltar al contenido"** con `outline: 2px solid rgb(255,77,77)`; orden logo → Inicio → Proyectos; `Enter` en el skip link → foco `main#contenido`, hash `#contenido` |
| E17 | Menú móvil a 360 px | Abre con foco en "Cerrar", `aria-expanded=true`, `body overflow: hidden`; `Escape` cierra, `aria-expanded=false`, `body` visible y **foco devuelto a "Menú"** |
| E18 | Cambio de ruta en cliente | Foco en `MAIN#contenido`; `role="status"` anuncia **"Página cargada: Proyectos"**; `scrollY` 0 |
| E19 | Artefacto: metadatos y estructura | `version.json` 0.1.0; 404 real con `<title>Página no encontrada - Sebastián Quintero</title>` y `<h1>Esta página no existe</h1>`; 2 `theme-color` (claro/oscuro); `aria-required` en **5** campos; JSON-LD `Person` con `image` y `<` escapado; 0 assets inexistentes; 0 enlaces internos rotos; `[PENDIENTE]`: **63** en 10 documentos |

**Métodos:** `npm run ci`, `npm run smoke`, `npm run verify:build`, `npm run content:check`, handler real del API con dobles en memoria, servidor HTTP local que expone los handlers (`:4010`) y Chrome 152 headless controlado por WebSocket (CDP): navegación, inyección de `fetch` simulado, `axe-core`, medición de contraste, reflow, teclado y `PerformanceObserver`. Los scripts auxiliares se ejecutaron desde `docs/qa/.tmp/` y **se eliminan al cerrar el informe**; no se modificó código ni documentación de otros roles.

---

## 4. Estado de los defectos declarados

Leyenda: **CORREGIDO** · **PERSISTE** · **REGRESIÓN** · **NO VERIFICABLE**.

| ID | Sev. | Estado | Evidencia |
|---|---|---|---|
| **QA-001** | High | **CORREGIDO** | `ContactPage` conserva la clave en un `useRef` y la reutiliza; `submitContact` acepta `SubmitOptions.idempotencyKey` y crea `AbortController` a 10 s. Medido: tras fallo de red el reintento envía **la misma clave** (`mismaClave: true`) y termina en éxito; con la petición colgada el error aparece a **11,0 s**, el botón vuelve a "Enviar mensaje" con `aria-disabled="false"` y el reintento reutiliza la clave. En el API, dos peticiones con la misma clave → `200 duplicate:true` y **1 fila** |
| **QA-002** | Medium | **CORREGIDO (código) / condición de release (artefacto)** | `action` = `${apiBase}/api/contact`; `STRICT_CONTENT=1` falla con `action` relativa y pasa con artefacto construido para un API real (E8). El artefacto por defecto sigue publicando `action="/api/contact"` mientras no se defina `VITE_API_BASE_URL` → §12 |
| **QA-003** | Medium | **CORREGIDO** | Honeypot en contenedor `position:absolute` desplazado a `left:-9999px`, `1px×1px`, `overflow:hidden`, `aria-hidden="true"`, `tabindex="-1"`; `display` es `inline-block`, nunca `none` (medido). El diseño v1.1 admite explícitamente esta técnica |
| **QA-004** | Medium | **CORREGIDO** | `422` con 2 campos → **1 sola** región `alert` (resumen). Vacío → **1**. `429`, `500`, red y timeout → **1**. La alerta global solo se renderiza cuando no hay errores de campo que listar |
| **QA-005** | Medium | **PERSISTE (parcial)** | Microcopy por campo: **4 de 9** mensajes coinciden literalmente. Correctos: "Escribe tu nombre.", "Escribe tu correo electrónico.", "El mensaje debe tener al menos 20 caracteres.". Divergentes: `reason` → "Selecciona un motivo." (catálogo: "Elige el motivo de tu mensaje."); `message` → "Escribe un mensaje." ("Escribe tu mensaje."); `consent` → "Marca la casilla para continuar." ("Marca esta casilla para que podamos tratar tus datos y responderte."); `email:invalid_format` → "El correo no tiene un formato válido." ("Escribe un correo válido, por ejemplo nombre@dominio.com."); `name:invalid_characters` → "…no puede contener los símbolos…" ("…no puede incluir…"). El resumen sigue usando `<p>` "Revisa N campos antes de enviar:" en lugar de `<h2>` + "Hay N campos que necesitan corrección." |
| **QA-006** | Medium | **PERSISTE (parcial)** | Corregido: `aria-busy="true"` en `<form>` y `role="status"` con "Enviando el mensaje…" durante el envío. Falta: los campos **no** pasan a `readonly` (`readOnly: [false,false,false]` medido a 350 ms del envío con `fetch` lento) |
| **QA-007** | Medium | **CORREGIDO (comportamiento) / PERSISTE (microcopy)** | `429` con 42 s: `aria-disabled="true"` en el botón de envío, cuenta atrás visible ("Reintentar en 42 s"), anuncio único al entrar ("Demasiados envíos seguidos. Espera antes de reintentar.") y **anuncio al rehabilitar** ("Ya puedes volver a enviar el mensaje.", verificado a los 3 s). Divergencias: el texto de la alerta no es el del catálogo ("Recibí varios envíos seguidos. Espera {n} segundos antes de volver a intentarlo.") y la cuenta atrás no va en la etiqueta del botón de envío (`Espera 00:42`) sino en un botón secundario |
| **QA-008** | Medium | **PERSISTE (parcial)** | Corregido: botón **"Reintentar"** en `5xx`/red/timeout y reintento con la misma clave. Falta: **0 enlaces `mailto:`** en `/contacto/` y `/privacidad/` (medido en HTML y en DOM); el "canal alternativo" enlaza a `/privacidad/`, que aún tiene `[PENDIENTE: correo de privacidad]`. El fallo de red sigue mostrando el texto de `503` ("El formulario no está disponible ahora mismo…") en lugar de "No pudimos conectar con el servidor…". El timeout sí tiene texto propio ("El envío tardó demasiado…"), tampoco el del catálogo |
| **QA-009** | Medium | **PERSISTE (parcial)** | Corregido: el `<h1>` se conserva, foco al `<h2>` "Mensaje enviado", `role="status"`, **"Gracias, Sebastián."** con nombre y aviso de duplicado ("Tu mensaje ya se había recibido; no lo enviamos de nuevo…"). Falta: **fecha y hora** (`<time datetime>`), que el diseño §6.1 exige |
| **QA-010** | Medium | **CORREGIDO** | `html.theme-switching * { transition: none !important }` + clase aplicada antes de cambiar `data-theme`. Medido en ambos sentidos: `transitionDuration` = **0s** en el instante del cambio y color final inmediato (t0 = t50 = t400), sin interpolar |
| **QA-011** | Medium | **CORREGIDO (presupuesto 110 KB)** | **105,58 KB gzip** de JS inicial (`vendor-react` 95,39 + `app` 10,03), **4,4 KB de margen** sobre el presupuesto revisado (95 → 110 KB, ADR-015). `ContactPage` 5,40–5,70 KB según build; resto de rutas ≈ 1,3 KB. `zod` **no aparece en ningún chunk** del artefacto. CSS 6,3 KB, fuente 47,2 KB |
| **QA-012** | Medium | **PERSISTE (riesgo bajo)** | `npm audit`: **12 hallazgos — 7 moderate, 3 high, 2 critical**. Los 2 críticos (`vitest`/`tinypool`) son tooling de test, no se despliegan. Los 3 altos: `react-router` (open redirect en `<Link>`/`useNavigate`, `deserializeErrors`, ReDoS), `vite-imagetools` y `sharp` (build). Evaluación: el sitio es estático, las rutas son fijas y generadas en build, **no existe `useNavigate`/`redirect()` en `src/`** y los `<Link to>` son literales; `__staticRouterHydrationData` es generado en build. El ReDoS solo afectaría al propio navegador del visitante que escriba una URL patológica. Riesgo real bajo; el gate de auditoría sigue en rojo |
| **QA-013** | Medium | **CORREGIDO** | `smoke` valida forma (`ok`, `data.status`) y declara "omitido" cuando en `:3000` responde otro servicio; con `API_BASE_URL` explícito **falla** (E4) |
| **QA-014** | Low | **CORREGIDO** | `aria-required="true"` en los 5 campos obligatorios (name, email, reason, message, consent) |
| **QA-015** | Low | **PERSISTE** | "Motivo" sigue siendo `<select>` (0 `input[type=radio]`). Accesible y operable, pero no el patrón de `04-formulario` §1.1 |
| **QA-016** | Low | **CORREGIDO** | Enlace de CV en la cabecera a 1440 px (`hidden md:inline-flex`), 46×44 px, `download="Sebastian-Quintero-CV.pdf"` |
| **QA-017** | Low | **PERSISTE** | Dos enlaces con el texto exacto "Ver caso de estudio" en `/proyectos/`, sin texto oculto con el título |
| **QA-018** | Low | **PERSISTE (parcial)** | Corregido: tema **44×44**, "Menú" **64×44**, "CV" 46×44, casilla **24×24**, envío 143×44. Pendiente: enlaces del pie **17 px** de alto (WCAG 2.2 AA se cumple por la excepción de espaciado) |
| **QA-019** | Low | **PERSISTE (parcial)** | El mensaje de error ya incluye icono "⚠" (`aria-hidden`) en color `--accent-text`, pero el campo con `aria-invalid="true"` mantiene **borde 1 px** y sin cambio de fondo (medido) |
| **QA-020** | Low | **CORREGIDO (código)** | JSON-LD `Person` con `image: https://…/og/default.png`, `name`, `jobTitle`, `url` y `<` escapado. `sameAs: []` sigue pendiente por contenido (perfiles) |
| **QA-021** | Low | **PERSISTE** | `/sobre-mi/` sigue mostrando `[PENDIENTE: fotografía]` sin `<img alt>` (hueco reservado, sin CLS) |
| **QA-022** | Low | **PERSISTE** | `/contacto/?motivo=freelance&servicio=landing-page` aplica la preselección pero conserva la query (`location.search` sin cambios) |
| **QA-023** | Low | **CORREGIDO** | Dos `<meta name="theme-color">`: `#FFFFFF` (`prefers-color-scheme: light`) y `#0A0A0A` (`dark`) |

### Hallazgos de revisión

| ID | Estado | Evidencia |
|---|---|---|
| REV-02 | **CORREGIDO** | `RootLayout` enfoca `main#contenido` y anuncia "Página cargada: {h1}" con `role="status"` (E18); el diseño v1.1 lo recoge en A11Y-KBD-10 |
| REV-03 | **CORREGIDO** | `api/_lib/deadline.ts` con `remainingMs`/`assertAlive`/`budgetFor`; presupuestos 9 s (contacto), 2 s (health), 8 s (cron) aplicados; BD lenta + 200 ms → `503` en 208 ms |
| REV-05 | **CORREGIDO** | `api/[...path].ts` → `404 { ok:false, error:{ code:'not_found', requestId } }`; origen ajeno → `403` |
| REV-07 | **CORREGIDO** | `.vercelignore` excluye `src/`, `docs/`, tests, `dist/`, etc. |
| REV-08 / REV-30 | **CORREGIDO** | Política con HMAC de IP y transferencia internacional (texto presente en `/privacidad/`) |
| REV-15 | **CORREGIDO** | `dist/version.json` con `version` y `builtAt`; `VITE_APP_VERSION` soportado |
| REV-18 | **CORREGIDO** | `<title>Página no encontrada - Sebastián Quintero</title>` y `<h1>Esta página no existe</h1>` |
| REV-19 | **CORREGIDO** | `getRouteMeta('/ruta/')` sustituye los índices mágicos en 6 páginas |
| REV-20 | **CORREGIDO** | `markdown-it` fuera de `package.json` y del lockfile |
| REV-22 | **CORREGIDO** | El JSON-LD no contiene `<` sin escapar |
| REV-31 | **CORREGIDO** | `enforceHealthThrottle` (60/min por IP, namespace separado); 61 peticiones → 1×`429` |
| Extras | **VERIFICADOS** | Test `axe` del formulario en CI; `aria-required`; CV en cabecera; `theme-color` oscuro; etiqueta constante "Tema oscuro" + `aria-pressed` (cierra O-03) |

---

## 5. Regresiones y hallazgos nuevos

No se encontró **ninguna regresión** funcional: CI en verde, 0 violaciones de axe, 0 errores de consola en las 9 rutas, 0 desbordamientos, 0 secretos, CSP completa.

Hallazgos nuevos, todos menores:

| ID | Sev. | Título | Detalle |
|---|---|---|---|
| **QA-024** | Low | Región `role="status"` con `aria-live="assertive"` para el 429 | `05-accesibilidad`/`04-formulario` §12 dicen expresamente "no se usa `aria-live="assertive"` manual (se usa `role="alert"`)". La implementación añade `role="status" aria-live="assertive"` para el aviso de rate limit. Funciona (ya no anuncia cada segundo), pero contradice la regla y `role="status"` implica `polite`. Archivo: `src/pages/contact/ContactPage.tsx` |
| **QA-025** | Low | Copy técnico visible al usuario | Tras un reintento se muestra "Reintento con la misma clave de envío." (`attempts > 1`): expone un detalle de implementación y no está en el catálogo de diseño |
| **QA-026** | Low | El gate estricto de contenido no cubre todos los placeholders publicados | `verify:build` con `STRICT_CONTENT=1` solo busca `[PENDIENTE]` en `/` y `/contacto/`, y `content:check` solo inspecciona contenido tipado. Los marcadores escritos **en JSX** (`[PENDIENTE: fotografía]` en `AboutPage`, `[PENDIENTE: enlaces a repositorio y demo]` en `ProjectDetailPage`) no los detecta ningún gate: si se completa el contenido tipado, ambos gates pueden pasar y publicarse `/sobre-mi/` y los casos de estudio con placeholders. Hoy no ocurre porque `/` sigue fallando |
| **QA-027** | Low | La CSP deriva el host del API de `SITE_DOMAIN` y nadie lo valida | `deploy/.htaccess` fija `connect-src https://api.[DOMINIO]` y `form-action` igual; `postbuild` sustituye `[DOMINIO]` con `SITE_DOMAIN` o el host de `VITE_SITE_URL`, pero `verify:build` **no** comprueba que coincida con `VITE_API_BASE_URL`. Un API en otro host (p. ej. `*.vercel.app`) pasaría `STRICT_CONTENT=1` y la CSP bloquearía el envío en producción. Riesgo de configuración de release |

Observaciones del informe anterior: **O-03 corregida** (etiqueta constante "Tema oscuro" + `aria-pressed`). **O-01, O-02, O-04, O-05, O-06 y O-07 siguen vigentes** (tercer CTA del hero, texto "CV en PDF" en el pie, falta `size-adjust` de la fuente de reserva, menú móvil hasta 768 px, falta `aria-describedby` en correo/consentimiento y `autocomplete` en `reason`/`serviceId`, y composición del resumen y del `z-index`).

Además: `dist/.vite/manifest.json` y `dist/.vite/ssr-manifest.json` se publican (rutas internas y nombres de chunk). No son secretos; conviene excluirlos del artefacto público.

---

## 6. Formulario: matriz de estados (Chrome 152, `fetch` simulado)

| Estado | Esperado | Medido | Estado |
|---|---|---|---|
| **Vacío (cliente)** | 1 alerta, foco al primer campo, valores conservados | `alertCount: 1` ("Revisa 5 campos antes de enviar: …"), foco `#name`, `aria-invalid` en 5 campos, 0 peticiones | ✔ (microcopy ✗) |
| **`422` con `fields`** | 1 alerta + mensajes por campo + foco | `alertCount: 1`, 2 campos marcados, foco `#name`, valores intactos | ✔ |
| **`429` (42 s)** | Bloqueo, cuenta atrás, anuncio al rehabilitar | Alerta "Demasiados envíos seguidos. / Podrás reintentar en 42 s.", botón secundario "Reintentar en 42 s", envío `aria-disabled="true"`, anuncio único; a los 3 s (caso corto) anuncia "Ya puedes volver a enviar el mensaje." | ✔ (texto ✗) |
| **`500`** | Alerta + `mailto` + Reintentar | Alerta "Algo falló en nuestro lado. Escríbenos por correo.", **Reintentar** ✔, **0 `mailto`** ✗ | Parcial |
| **Fallo de red** | Texto de conexión + Reintentar | Texto de `503` ✗ + Reintentar ✔; reintento con la **misma clave** → éxito | Parcial |
| **Timeout 10 s** | Error a los 10 s + Reintentar con la misma clave | Error a **11 021 ms**, texto propio "El envío tardó demasiado…", botón libre, misma clave, reintento OK | ✔ (texto ✗) |
| **`200`** | `<h1>` conservado, confirmación con nombre/fecha, foco al `<h2>` | `<h1>` presente, "Gracias, Sebastián. …", foco `H2`, `role="status"`; **sin fecha/hora** ✗ | Parcial |
| **`200 duplicate`** | Aviso de duplicado | "Tu mensaje ya se había recibido; no lo enviamos de nuevo…" | ✔ |
| **Doble envío (2 clics a 80 ms)** | 1 petición | **1 petición**, 1 clave | ✔ |
| **3 envíos en el mismo tick** | Sin fila duplicada | 3 peticiones con **la misma clave**; el API responde `duplicate:true` y deja **1 fila** | ✔ (por idempotencia) |
| **Enviando** | `aria-busy`, `role="status"`, `readonly` | `aria-busy="true"`, "Enviando el mensaje…" ✔, `readOnly: false` ✗ | Parcial |
| **Sin JS** | `303` → `/contacto/gracias/`; `422` HTML | `303` + `Location` y página de gracias ✔; `422` HTML con `<h1>`, mensaje del campo, 0 PII ✔ | ✔ (con `action` absoluta) |

**Doble envío con la misma clave en el API (E5):** segunda petición → `200 duplicate:true`, mismo `submissionId` y `db.messages.size === 1`. El índice único de `idempotency_key` se respeta también al persistir (conflicto → búsqueda por clave).

---

## 7. Mediciones

### 7.1 Peso del artefacto (gzip, nivel 9)

| Recurso | KB gzip | Presupuesto | Estado |
|---|---|---|---|
| JS inicial (`vendor-react` 95,39 + `app` 10,03) | **105,58** | ≤ 110 (ADR-015) | ✔ 4,4 KB de margen |
| `ContactPage` (ruta `/contacto/`) | 5,40–5,70 | — | ✔ |
| Resto de rutas | 0,59–1,28 | — | ✔ |
| CSS | 6,31 | ≤ 20 | ✔ |
| Fuente (woff2, subset latin) | 47,24 | ≤ 60 | ✔ |
| HTML inicio | 3,76 | — | ✔ |
| Inicial completo (HTML + CSS + JS) | 115,67 | — | ✔ (≤ 600 KB) |
| Con fuente: primer render | 162,91 | — | ✔ |

Medición reproducible con el comando del checklist (`zlib` por defecto): `TOTAL inicial: 105.6 KB gzip`. Coincide con lo publicado en `01-stack.md` §10.1.1 y `05-checklist-release.md` §5.

### 7.2 Core Web Vitals (Slow 4G + CPU 4×, localhost, 3 pasadas)

| Ruta | FCP / LCP | CLS | TBT | Recursos |
|---|---|---|---|---|
| `/` | 1088–1576 ms | 0,0027 | 0–151 ms | 7–8 |
| `/contacto/` | 1220–1284 ms | 0,0008 | 0–82 ms | 9 |

LCP es **texto pre-renderizado** (no espera JS). INP **no medido** (sin interacciones instrumentadas en el entorno). Los valores son de laboratorio con red simulada, no datos de campo.

### 7.3 Accesibilidad

| Comprobación | Resultado |
|---|---|
| axe 4.11 (9 rutas × 2 temas) | **0 violaciones**; `color-contrast` `incomplete` en 3 rutas (fondos translúcidos) → cubierto por medición manual |
| Contraste manual (9 rutas × 2 temas) | **0 pares** por debajo de 4,5:1 / 3:1 |
| Teclado | Skip link primero y visible (outline 2 px); `Enter` → `main#contenido`; orden visual coherente |
| Foco tras validación | Foco programático en `#name` **sin anillo visible** (`:focus-visible` no aplica a foco por script). No impide corregir: el mensaje está junto al campo |
| Cambio de ruta | Foco en `main` + anuncio con el `h1` |
| Menú móvil | Foco al abrir en "Cerrar", `Escape` cierra y devuelve el foco al disparador |
| Objetivos táctiles | 44×44 (tema), 64×44 (menú), 24×24 (casilla), 143×44 (envío); pie 17 px |
| `prefers-reduced-motion` | Regla global presente; `theme-switching` no interfiere |

### 7.4 Artefacto, seguridad y release

- **CSP:** 3 hashes `sha256` declarados y usados, 0 scripts inline sin cubrir, sin `unsafe-inline`; `frame-ancestors 'none'`, `object-src 'none'`, `upgrade-insecure-requests`.
- **Secretos:** 0 hallazgos en los 31 archivos de texto de `dist/`.
- **Cabeceras de Hostinger:** **NO VERIFICABLE** (sin despliegue). El `.htaccess` incluye CSP, HSTS, `nosniff`, `Referrer-Policy` y `X-Robots-Tag: noindex` global provisional (bloque 9).
- **404:** estado HTTP real, documento propio, `noindex`, sin soft-404.
- **`robots.txt`/`sitemap.xml`:** 8 URLs, `Sitemap:` absoluto, `/contacto/gracias/` y `/cv/` excluidos del sitemap.

---

## 8. Riesgos no cubiertos

| Vacío | Motivo | Qué falta |
|---|---|---|
| INP real | Sin instrumentación de interacciones ni campo | `web-vitals` en producción o Lighthouse con `--throttling-method=devtools` en CI |
| Firefox / WebKit / iOS / Android | No hay Playwright en `devDependencies` (requiere aprobación) | Matriz de 3 motores y prueba en dispositivo real |
| Lectores de pantalla (NVDA/VoiceOver) | No disponibles en el entorno | Guion de `05-accesibilidad` §13.2 ejecutado por una persona |
| `forced-colors` / High Contrast | Sin emulación | Prueba manual en Windows High Contrast |
| FOUC visual con tema oscuro | No se captura el primer pintado | Vídeo con `prefers-color-scheme: dark` |
| Persistencia real, correo, purga y `/api/health` desplegado | Sin Neon/Resend/dominio | Release a staging (`04-release.md` §7–§8) |
| Cabeceras reales del hosting y CORS real | Sin despliegue | Smoke en staging con `curl -I` |
| Zoom 200 % del navegador | Aproximado con viewports equivalentes (320 px) | Prueba manual de zoom (Ctrl +) |

---

## 9. Decisiones y supuestos

1. **Commit de referencia `dd81355`.** La rama avanzó tres commits durante la ejecución; al detectarlo se reconstruyó el artefacto y se repitieron CI, smoke, formulario, axe, contraste, reflow y teclado. Las cifras de la primera pasada (`c87d99d`) no se usan.
2. **Puerto 4173 ya ocupado:** se usó el servidor existente (PID 6132), que sirve el `dist/` regenerado (verificado por `version.json`). No se levantó un segundo servidor.
3. **`:3000` está ocupado por otro producto** (`Farmanimal API`). Se usa a propósito para probar que el smoke no lo acepta como propio.
4. **Envío sin JS:** se reprodujo con el bundle bloqueado y `form.submit()` (POST nativo, sin `submit` de React) contra el artefacto con `action` absoluta y los handlers reales del API servidos en `:4010` con dobles en memoria.
5. **Estados `422/429/500/red/timeout/200`:** se sustituyó `window.fetch` en la página; se valida la UI, no el transporte. El transporte se valida aparte contra los handlers reales (E5).
6. **Presupuesto de JS:** se evalúa con la cifra revisada (110 KB, ADR-015) que el `lead` indicó y que ya figura en `01-stack.md` y en el checklist. Se reporta además la medición real.
7. **`[PENDIENTE]` y cuentas/DNS** se tratan como condición de release, no como defecto, salvo cuando revelan una carencia de código (QA-008, QA-021, QA-026).
8. **No se modificó** `src/`, `api/`, `shared/`, `scripts/`, `deploy/` ni documentación de otros roles; solo se escribió en `docs/qa/`.

---

## 10. Recomendación de regresión y despliegue

**Si se corrigen QA-005, QA-006, QA-008 y QA-009 (microcopy y estados), repetir como mínimo:**

1. `npm run ci` completo (235 tests) y `npm run smoke` contra el artefacto nuevo.
2. Formulario en navegador: vacío, `422`, `429` (inicio y fin de la espera), `500`, red, timeout, `200`, `200 duplicate`, doble envío y reintento con la misma clave.
3. `STRICT_CONTENT=1 npm run verify:build` **y** `STRICT_CONTENT=1 npm run content:check` (los dos gates, no solo uno).
4. axe en `/contacto/` (claro y oscuro) y contraste del texto nuevo.

**Despliegue:** no publicar indexado hasta que (a) no queden medios de este informe, (b) se cumplan las condiciones de §12 y (c) exista un ensayo de rollback. Es viable publicar `dist/` en Hostinger y `api/` en Vercel por separado, verificando `version.json` y `/api/health` antes de retirar el `noindex`.

---

## 11. Pendientes que son **condición de release** (no defectos)

1. **Contenido definitivo:** 63 `[PENDIENTE]` en los 10 documentos (propuesta de valor, ciudad, universidad, programa, semestre, plazos de servicio, responsable y canal de privacidad, enlaces del pie, fotografía, resumen y cuerpo de los 2 proyectos, plazo de respuesta). `STRICT_CONTENT=1` debe pasar en `content:check` **y** `verify:build`.
2. **Retirar el bloque 9 del `.htaccess`** (`X-Robots-Tag: noindex, nofollow` global) cuando el contenido sea definitivo.
3. **Configurar `VITE_SITE_URL`, `VITE_API_BASE_URL` y `SITE_DOMAIN`** de forma coherente (el API se asume en `api.<dominio>` por la CSP; ver QA-027). Hoy el artefacto publica `example.com` y `action` relativa.
4. **Cuentas y secretos:** Neon, Resend, `CONTACT_TO_EMAIL`, `IP_HASH_PEPPER`, `ALLOWED_ORIGINS`, `CRON_SECRET`, `POLICY_VERSION` (opcional) y SPF/DKIM/DMARC.
5. **Migración** `db/migrations/0001_init.sql` aplicada con `npm run db:migrate` (idempotente).
6. **Backup y rollback** según `04-release.md` §4 y §6, con ensayo de restauración documentado.
7. **Reemplazar `/cv/sebastian-quintero-cv.pdf`** (hoy documento provisional) y **subir la `version`** de `package.json` (0.1.0 es la de desarrollo).
8. **Definir `publicEmail`** en el modelo de contenido para poder cumplir US-11 y cerrar QA-008 sin código nuevo.
