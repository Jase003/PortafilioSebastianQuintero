# 04 · Cierre de revisión (ciclo 3)

**Producto:** Portafolio web profesional de Sebastián Quintero · **Rama:** `feat/portfolio-mvp`
**Revisión:** cierre de los hallazgos de `docs/review/03-revision-ciclo2.md`
**Fecha:** 2026-12-13 · **Revisor:** `revisor`
**Informes previos (intactos):** `01-revision-codigo.md`, `02-seguridad-privacidad.md`, `03-revision-ciclo2.md`.

---

## 1. Alcance, evidencia y límites

Revisé únicamente los hallazgos abiertos del ciclo 2 y las correcciones declaradas, más las regresiones posibles en los flujos tocados. La verificación combina **lectura de código** y **evidencia en disco**:

| Evidencia | Contenido verificado |
|---|---|
| `ci.log` | `typecheck` y `lint` sin salida de error; `content:check OK — 2 proyectos, 4 servicios, 6 rutas`; **19 archivos / 235 tests pasados**; build SSG de **10 documentos** (9 páginas + 404); `postbuild` con **3 hashes CSP** y `version.json (0.1.0)`; `sitemap: 8 URLs`; **`verify:build OK — 9 páginas`** (líneas 6-138). |
| `test-run2.log` | Segunda ejecución independiente: **19 archivos / 235 tests pasados** (líneas 33-34). |
| `dist/` | Artefacto del build: 9 páginas + `404.html` + `version.json` + `.htaccess` con 3 hashes; sin `[DOMINIO]`; sin `unsafe-inline` fuera de comentarios. |
| `docs/qa/03-regresion-ciclo2.md` | **No existe.** `docs/qa/` solo contiene el informe y los defectos del ciclo 1; `docs/qa/.tmp/` tiene los scripts del ciclo 2, pero no un informe de resultados. La regresión independiente de `qa` sobre este cierre queda pendiente de proceso (no es un defecto de código). |

**Límites:** la shell solo permite Git de lectura; **no ejecuté** `npm run ci`, `smoke` ni `vitest`. No hice deploy, así que la precedencia real del catch-all en Vercel y la configuración del proyecto siguen sin verificarse en la plataforma. No modifiqué nada fuera de `docs/review/`.

---

## 2. Tabla de verificación de hallazgos

| ID | Estado | Evidencia verificada | Comentario |
|---|---|---|---|
| **REV2-02** | **RESUELTO PARCIAL** → nuevo **REV3-01** | `src/pages/contact/ContactPage.tsx:106-112,118-128,248-292`; `docs/design/04-formulario-y-estados.md:248,322` | La cuenta atrás **ya no se interpola** en regiones vivas: el contador está en `<p aria-hidden="true">` (`:289-291`) y en la etiqueta del botón (`:300`). La región separada (`:274-279`) solo escribe al inicio y al final (`:119-128`). **Queda un doble anuncio** y una contradicción al final (REV3-01). |
| **REV2-01** | **RESUELTO** | `vercel.json:3` (`"framework": null`); esquema oficial de Vercel (`framework` acepta `null` = "no framework is selected") | Desactiva la detección del preset Vite, que era el riesgo. La confirmación real sigue siendo el primer deploy (fuera de alcance aquí); no es un defecto de código. |
| **REV2-04** | **RESUELTO** | `.env.example:17-18`; `docs/devops/01-infraestructura.md:302`; `docs/devops/05-checklist-release.md:146` | `POLICY_VERSION` documentada como opcional, con la advertencia de que, si se define, debe coincidir con el formulario. |
| **REV2-05** | **RESUELTO** | `src/lib/contact-validation.ts:73-79`; `src/pages/contact/ContactPage.tsx:195-201,281-292` | Un `422` con `field: policyVersion` se convierte en `policy_version_mismatch`, sin resumen sobre el campo oculto y sin foco a un control inexistente. El mensaje pide recargar. |
| **REV-15** | **RESUELTO** | `scripts/postbuild.ts:138-150`; `dist/version.json`; `docs/devops/05-checklist-release.md:97` | `version.json` usa `VITE_APP_VERSION` si existe y `package.json` como respaldo; el artefacto local muestra `0.1.0`. |
| **REV-19** | **RESUELTO** | `src/content/route-meta.ts:2-4`; `src/components/seo/Seo.tsx:3,22`; `src/pages/project-detail/ProjectDetailPage.tsx:5,42`; `src/pages/not-found/NotFoundPage.tsx:4,10`; `src/pages/contact-thanks/ThanksPage.tsx:4,10` | Nombre del sitio centralizado en `site.name`. Verificado en `dist`: títulos, `og:site_name` y canonical coherentes en inicio, contacto, caso de estudio y 404. |
| **O-03** | **RESUELTO** | `src/components/layout/ThemeToggle.tsx:11-12`; `ThemeToggle.test.tsx:12,19`; `dist/index.html` | Nombre accesible constante "Tema oscuro" + `aria-pressed`; test actualizado. |
| **REV2-10** | **RESUELTO** | `docs/devops/05-checklist-release.md:17,25,69,91,94,146`; `docs/architecture/01-stack.md:10,58`; `docs/architecture/04-adrs.md:365` | Checklist a **235 tests**, **3 hashes**, **110 KB** con medición 105,5 KB y `POLICY_VERSION` opcional; ADR-015 recogido. |
| **REV2-11** | **PARCIAL** → nuevo **REV3-02** | `docs/devops/01-infraestructura.md:125` frente a `deploy/.htaccess:84-85,130-131` | La tabla de caché sigue afirmando `/fonts/*` → `immutable` "nombre con hash"; el `.htaccess` aplica `max-age=604800, must-revalidate`. Desfase documental. |
| **REV2-03** | **RESUELTO** | `docs/architecture/03-contratos-api.md:12,45-47,118-120` | El contrato ya documenta `403`, `429` y `Retry-After` para health, el bucket 60/min y el fail-open. |
| **REV2-06** | **PERSISTE (nit)** | `src/lib/contact-client.ts:28-32,50-52` | Si un llamador pasa `signal`, se ignora el `AbortController` interno y el límite de 10 s deja de aplicarse. `ContactPage` no pasa señal: impacto nulo. Sigue sin test de abort. |
| **REV2-07** | **RESUELTO** | `src/lib/contact-validation.ts:77` | `request_timeout` tiene microcopy propio ("El envío tardó demasiado…"). |
| **REV2-08** | **RESUELTO** | `scripts/postbuild.ts:142,150`; `docs/devops/01-infraestructura.md:72` | `VITE_APP_VERSION` ya se consume en `version.json`; la documentación lo refleja. |
| **REV2-09** | **ACEPTADO (alineado con diseño)** | `ContactPage.tsx:294-301`; `docs/design/04-formulario-y-estados.md:234` | El botón deshabilitado con la cuenta atrás en su etiqueta es el patrón que el diseño pide; ya no es un control muerto por accidente. |
| **REV2-12** | **RESUELTO** | `ci.log:88-116,138` | El SSG con rutas `lazy` renderiza 10 documentos y `verify:build` valida 9 páginas con `<h1>`/metadatos. Riesgo cerrado por evidencia de build. |
| **REV2-13** | **PENDIENTE DE VERIFICACIÓN (fuera de código)** | `api/[...path].ts`; `vercel.json` | La precedencia del catch-all frente a `contact/health/cron` se confirmará en el primer deploy/`vercel dev`. |
| **REV2-14** | **RESIDUAL (aceptado)** | `api/contact.ts:226-238`; `api/_lib/db.ts:49-63` | La lectura del cuerpo no está acotada por el deadline y el abort del driver no garantiza cancelar la sentencia. Sin cambios; documentado como riesgo operativo. |
| **REV2-15** | **RESIDUAL (fuera de alcance)** | `api/_lib/testing.ts`; `db/migrations/0001_init.sql` | El SQL real sigue sin ejecutarse contra Neon; sin cuentas no es un defecto de código. |
| **REV-01…REV-31** | **Sin regresiones** | Ver §3 | Los 4 majors del ciclo 1 y los resueltos del ciclo 2 siguen resueltos; no encontré reaperturas. |

---

## 3. Regresiones comprobadas

| Área | Resultado | Evidencia |
|---|---|---|
| **Foco del éxito** | Sin regresión | `<h1>` se conserva (`ContactPage.tsx:230-239`); panel `role="status"` con `<h2 tabIndex={-1}>` y foco (`:243-260`, `:114-116`). |
| **Una sola alerta** | Sin regresión en la regla "una `role="alert"`" | Solo se pinta la alerta global si `summaryErrors` está vacío (`:219-222,281,318`); un 422 con campos muestra únicamente el resumen. |
| **Cuenta atrás** | Mejora: sin actualización por segundo | El contador está fuera de regiones vivas (`:289-291,300`); la región `role="status"` solo cambia al inicio/fin (`:118-128`). **Queda el doble anuncio del inicio y del fin (REV3-01).** |
| **`policy_version_mismatch`** | Sin regresión; mejora | Se detecta el campo (`:196`), se evita el resumen (`:219`), se muestra el mensaje específico (`:286`, `contact-validation.ts:74-76`) y no se mueve el foco a un campo oculto (`:200`). |
| **Nombre del sitio en títulos/canonical** | Sin regresión | `route-meta.ts:4`, `Seo.tsx:22`, detalle/404/gracias importan `site`; `dist/contacto/index.html`, `dist/index.html`, `dist/proyectos/proyecto-academico-1/index.html` y `dist/404.html` muestran "Sebastián Quintero" y canonical/correspondencia correctos. |
| **`version.json`** | Sin regresión | `dist/version.json` = `{ version: "0.1.0", builtAt: … }`; el fallback funciona y el archivo queda con `must-revalidate` por `FilesMatch` del `.htaccess`. |
| **`vercel.json`** | Config válida; sin regresión | `framework: null` es válido en el esquema oficial ("When `null` is used no framework is selected"); `installCommand`, `functions`, `crons` y `headers` siguen intactos. |
| **CSP/hashes** | Sin regresión | `dist/.htaccess:110` contiene 3 hashes; `verify:build` valida cada `<script>` inline del artefacto (`ci.log:138`). `unsafe-inline` solo aparece en comentarios del `.htaccess` (verificado en `dist`). |
| **Tema** | Sin regresión | Nombre constante y `aria-pressed`; el HTML generado lo refleja. |
| **Éxito del formulario (nombre/duplicado)** | Mejora | `firstName` y `duplicateNotice` en el panel (`:188-192,251-255`); el aviso de duplicado explicita que no se reenvió. |
| **Artefacto** | Sin secretos ni marcadores | `dist` sin `[DOMINIO]`, sin `postgres://`, `sk_live_` ni `DATABASE_URL=`; `verify:build` en verde. |

---

## 4. Gates del `ci.log` (evidencia)

| Paso | Resultado | Línea del log |
|---|---|---|
| `typecheck` (app + scripts) | Sin errores | 6-8 |
| `lint` | Sin errores | 10-11 |
| `content:check` | `OK — 2 proyectos, 4 servicios, 6 rutas` | 17 |
| `test` | **19 archivos / 235 tests pasados** | 50-51 |
| `build` (SSG) | 10 documentos HTML (9 páginas + 404), chunks por ruta | 106-116 |
| `postbuild` | `.htaccess` con **3 hashes CSP**, 404 generado, `version.json (0.1.0)` | 126-128 |
| `sitemap` | 8 URLs | 133 |
| `verify:build` | **9 páginas verificadas** | 138 |

`test-run2.log` confirma 235/235 en una segunda ejecución (líneas 33-34). La configuración de Vitest en un único fork (`vite.config.ts:40-49`) queda justificada por la inestabilidad de jsdom+axe en Windows.

**Nota sobre el artefacto:** el `dist/` revisado es el de un build local/CI sin `VITE_API_BASE_URL`, por lo que el formulario prerenderizado conserva `action="/api/contact"` (`dist/contacto/index.html:17`) y el dominio es `example.com`. **No es un defecto**: el release se construye con `STRICT_CONTENT=1` y `VITE_API_BASE_URL`, y `verify:build` exige entonces `action` absoluta (`scripts/verify-build.ts:181-203`).

---

## 5. Hallazgos nuevos del cierre

### REV3-01 · Minor (accesibilidad) · Doble anuncio y mensaje contradictorio al final del 429

**Archivo:línea:** `src/pages/contact/ContactPage.tsx:274-279` (región `role="status"` con `aria-live="assertive"`), `:118-128` (efecto que escribe inicio/fin), `:281-292` (alerta `role="alert"`).

**Qué está mal y por qué importa**
La actualización por segundo está corregida, pero el bloqueo se anuncia **dos veces al empezar**: la alerta `role="alert"` muestra "Demasiados envíos seguidos." (`:284-286`) y, en el mismo instante, el efecto escribe "Demasiados envíos seguidos. Espera antes de reintentar." en la región separada (`:123`). Al llegar a cero ocurre lo mismo y además con mensajes opuestos: la alerta cambia a `messageForCode('rate_limited')` = "Espera un momento antes de volver a enviar." (re-anuncio assertivo) mientras la región dice "Ya puedes volver a enviar el mensaje." (`:125`). En pantalla queda una alerta que pide esperar junto a un botón "Reintentar" ya habilitado. Además, `role="status"` + `aria-live="assertive"` es una combinación contradictoria y el diseño prohíbe el assertive manual (`docs/design/04-formulario-y-estados.md:322`): "Solo el mensaje inicial (`role="alert"`) y el aviso final (`role="status"`)" (`:248`).

**Corrección sugerida**
Dejar el anuncio inicial en la alerta y usar una sola región `role="status"` (polite) para el aviso final; al llegar a 0, limpiar el estado `rate_limited` (o no cambiar el texto de la alerta) para que no se re-anuncie "Espera un momento…" ni contradiga el "Ya puedes…".

**Cómo verificarlo**
Simular `429` con `retryAfterSeconds: 5` y revisar con NVDA/VoiceOver que el inicio se anuncia una vez y el fin una vez, sin mensajes opuestos; comprobar que no hay `aria-live="assertive"`. No existe test automatizado de este estado (el axe de `ContactPage.a11y.test.tsx` solo cubre el formulario en reposo), así que la evidencia debe ser manual o de `qa`.

### REV3-02 · Minor (documentación) · Infraestructura sigue describiendo `/fonts/*` como inmutable

**Archivo:línea:** `docs/devops/01-infraestructura.md:125` frente a `deploy/.htaccess:84-85,130-131`.

**Qué está mal y por qué importa**
La tabla de caché dice `/assets/*`, `/fonts/*` → `public, max-age=31536000, immutable` con "nombre con hash". La fuente no lleva hash y el `.htaccess` aplica 7 días con revalidación. Un operador que valide contra la tabla marcaría como error el comportamiento correcto.

**Corrección sugerida**
Separar la fila: `/assets/*` inmutable; `/fonts/*` `max-age=604800, must-revalidate`.

**Cómo verificarlo**
`curl -sI https://<dominio>/fonts/inter-latin.woff2` y comparar con la tabla.

---

## 6. Seguridad y privacidad (delta de cierre)

- **Secretos:** `.env.example` solo placeholders; `dist` sin `[DOMINIO]`, `postgres://`, `sk_live_` ni `DATABASE_URL=` (grep sobre `dist`); `verify:build` escanea todo el artefacto (`ci.log:138`).
- **PII:** sin cambios en el modelo; el formulario no añade campos; el mensaje de éxito usa el nombre solo para el saludo local y el `submissionId` sigue siendo lo único que devuelve el API. No hay PII nueva en logs (`deadline_exceeded`, `policy_version`, `throttle.*`, `cron.*`).
- **CSP:** 3 hashes para 3 scripts inline; `script-src`/`style-src` sin `unsafe-inline` (solo comentarios); `form-action`/`connect-src` con el origen del API (en el artefacto local, `api.example.com`).
- **Privacidad:** `POLICY_VERSION` documentada como opcional y su validación es servidor-autoridad cuando se define; la política sigue declarando HMAC de IP y transferencia internacional (ciclo 2).
- **Sin regresiones** en rate limit, CORS, idempotencia ni deadline (lectura del código y tests del `ci.log`).

---

## 7. Veredicto

**APROBADO CON OBSERVACIONES.**

**No quedan bloqueantes ni majors.** Los cuatro majors del ciclo 1 y los hallazgos del ciclo 2 están cerrados, aceptados con justificación o degradados a menores documentados (REV3-01/REV3-02); las correcciones no introdujeron regresiones funcionales, de seguridad ni de datos. La única regresión de accesibilidad detectada es REV3-01 (menor).

**Abierto (todo menor o fuera del código):**

| ID | Severidad | Estado | Qué falta |
|---|---|---|---|
| REV3-01 | **Minor (a11y)** | Abierto | Doble anuncio inicio/fin del 429, `aria-live="assertive"` manual y mensaje final contradictorio. Corregir antes del release público si `qa` lo clasifica ≥ Medio. |
| REV3-02 | **Minor (doc)** | Abierto | Fila de `/fonts/*` en `01-infraestructura.md:125`. |
| REV2-06 | Nit | Persiste | `signal` externo anula el timeout de 10 s; sin impacto actual. |
| REV2-13 | Verificación | Pendiente de deploy | Precedencia real del catch-all en Vercel. |
| REV2-14 | Residual aceptado | Abierto | Lectura del cuerpo no acotada por el deadline; abort no garantiza cancelar la sentencia. |
| REV2-15 | Verificación | Fuera de alcance | SQL real contra Neon (sin cuentas). |
| — | Proceso | Pendiente | No existe `docs/qa/03-regresion-ciclo2.md`; `qa` debe firmar la regresión independiente sobre este commit. |

**Condiciones de release ya conocidas (no son defectos de código):** contenido `[PENDIENTE]` (34 marcadores), `noindex` global provisional, cuentas Neon/Resend/Vercel, DNS/SPF/DKIM/DMARC, `VITE_API_BASE_URL`/`VITE_SITE_URL` reales y migración aplicada. El release debe construir con `STRICT_CONTENT=1` para activar el gate estricto de dominio/`action`.

Con REV3-01/REV3-02 cerrados y la regresión de `qa` firmada, el trabajo queda listo para el release dentro de las condiciones anteriores.

---

## 8. Archivos

- **Creado:** `docs/review/04-cierre-revision.md` (este informe).
- **Sin cambios:** `docs/review/01-revision-codigo.md`, `02-seguridad-privacidad.md`, `03-revision-ciclo2.md`.
- **No modifiqué** `src/`, `api/`, `shared/`, `scripts/`, `deploy/`, `.github/`, `vercel.json` ni documentación de otros roles.
