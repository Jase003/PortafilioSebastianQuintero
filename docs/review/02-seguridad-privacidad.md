# 02 · Seguridad y privacidad

**Producto:** Portafolio web profesional de Sebastián Quintero · **Rama:** `feat/portfolio-mvp`
**Revisor:** `revisor` · **Fecha:** 2026-12-13
**Alcance:** superficie HTTP del API (`api/`), sitio estático (`.htaccess`), `vercel.json`, workflow de CI, modelo de datos y política de privacidad.
**Método:** lectura de código y configuración. No ejecuté escaneos ni pruebas activas; el análisis es estático y se apoya en la evidencia declarada por el equipo. Los hallazgos transversales se referencian con los IDs de `01-revision-codigo.md`; este documento añade REV-29…REV-31.

---

## 1. Modelo de confianza y superficie

| Componente | Expuesto a Internet | Estado | Confianza |
|---|---|---|---|
| Frontend estático (Hostinger) | Sí | Sin sesión, sin cookies, sin secretos | Contenido propio |
| `POST/OPTIONS /api/contact` | Sí | Anónimo; origen + honeypot + tiempo + rate limit + Zod | Entrada no confiable |
| `GET/HEAD/OPTIONS /api/health` | Sí | Anónimo, solo booleanos | Entrada no confiable (bajo valor) |
| `GET /api/cron/maintenance` | Sí | `Authorization: Bearer CRON_SECRET` | Secreto de plataforma |
| Neon (PostgreSQL) | No (solo desde Vercel) | Credenciales en el panel de Vercel | Interno |
| Resend (HTTP API) | Salida únicamente | Clave en el panel de Vercel | Tercero de confianza (procesador) |

No hay autenticación pública, ni sesiones, ni lectura de mensajes por API (ADR-012). El **activo a proteger** es: disponibilidad y coste del API/BD, integridad del buzón del autor (spam), confidencialidad de los datos del formulario y no filtrado de secretos.

---

## 2. OWASP Top 10 (2021) aplicable

| Riesgo | Estado | Evidencia | Observaciones |
|---|---|---|---|
| **A01 · Control de acceso roto** | ✅ Sin hallazgos | No hay endpoints de lectura; el único recurso privilegiado es el cron. Sin cookies/sesión que robar (contrato §1). CORS por lista blanca con eco (`api/_lib/http.ts:46-54,200-212`). | `401` vs `403` correctos; el origen no permitido recibe `403` antes de procesar (`contact.ts:436`). |
| **A02 · Fallos criptográficos** | ✅ Adecuado | HMAC-SHA256 con `IP_HASH_PEPPER` para IP (`throttle.ts:32-35`), SHA-256 para email (`:37-42`), comparación del secreto de cron en tiempo constante sobre digests (`cron/maintenance.ts:52-56`), TLS+HSTS. Sin cifrado casero. | El hash de email sin pepper es atacable por diccionario si la tabla se filtra; es una decisión del contrato (privacidad vs. utilidad). |
| **A03 · Inyección** | ✅ SQL parametrizado | Todas las consultas usan `$1…$8` (`contact-service.ts:40-104`, `throttle.ts:49-77`); no hay concatenación ni `sql.unsafe`. HTML del API escapado (`http.ts:290-300`). Sin `eval`/`new Function`. | XSS: solo un `dangerouslySetInnerHTML` (JSON-LD) — REV-22. |
| **A04 · Diseño inseguro** | ⚠️ Riesgos acotados | Descarte silencioso antes de validar; rate limit en BD; idempotencia. | El bucket `gap` se consume antes que `ip`/`email` (correcto), pero el throttle es *fail-open* si la tabla falla (`contact.ts:334-341`) y el `health` no tiene límite (REV-31). |
| **A05 · Mala configuración** | ⚠️ Menores | `.htaccess` completo (HSTS, CSP, `nosniff`, `X-Frame-Options: DENY`, `Permissions-Policy`, COOP, bloqueo de dotfiles, 404 real); `vercel.json` con cabeceras del API; `maxDuration` 10. | REV-07 (tests publicados), REV-06 (fuente inmutable), HSTS sin `includeSubDomains` (el subdominio del API depende de la HSTS de Vercel). |
| **A06 · Componentes vulnerables** | ⚠️ Aceptado por decisión | `npm ci` con lockfile; acciones fijadas por SHA; `npm audit` advisory en CI y bloqueante en la checklist (D-26); Dependabot sin auto-merge. | `critters` está deprecado en el lockfile y no se usa (REV-24); no hay auditoría automática que bloquee. |
| **A07 · Fallos de identificación** | ✅ Sin hallazgos | No hay login. El cron usa un secreto de alta entropía en cabecera comparado en tiempo constante; si falta `CRON_SECRET` responde `503` (falla cerrado). | — |
| **A08 · Fallos de integridad** | ✅ Adecuado | Lockfile versionado, `npm ci` estricto, `persist-credentials: false`, acciones por SHA, artefacto verificado (metadatos, 404, `.htaccess`, hashes CSP, secretos en `index.html`). | REV-04/REV-13: los gates son parciales (dominio/endpoint y bundle). |
| **A09 · Fallos de logging/monitoreo** | ⚠️ Configuración pendiente | Logs estructurados con lista blanca (sin PII), `X-Request-Id` en todas las respuestas, `/api/health` con booleanos. | El monitor externo y las alertas **no están configurados** (checklist: cuentan como pendientes de release, no defecto de código). |
| **A10 · SSRF** | ✅ Sin hallazgos | Única salida: `https://api.resend.com/emails` fija (`email.ts:12`). Ninguna URL controlada por el usuario llega a `fetch`. | — |

---

## 3. Superficie del API en detalle

### 3.1 Validación como autoridad
`ContactRequestSchema` es `strict()`, con límites exactos, `trim`, regex de email pragmática y `consent: true` literal (`shared/contact-contract.ts:134-146`). El servidor parsea **después** del filtro antispam y antes de tocar la BD. Los errores se mapean a un catálogo fijo y **no reflejan el valor enviado** (`http.ts:239-288`, `contact.ts:99-148`). Los mínimos se revalidan por puntos de código para no provocar un `CHECK` de la BD (`contact.ts:178-187`) — buen detalle.

### 3.2 CORS y CSRF
- `Access-Control-Allow-Origin` es **eco** de un origen de la lista blanca, nunca `*`; `Vary: Origin` siempre; **no** se emite `Allow-Credentials` (`http.ts:200-212`, `http.ts:46-54`); `OPTIONS` con origen ajeno → `403`.
- No hay cookies ni `Set-Cookie`; CSRF no aporta nada que robar. La protección real es el filtro de `Origin` + honeypot + rate limit, que es proporcional para un formulario anónimo. La rama sin JS envía `Origin` en navegadores modernos; un cliente sin `Origin` (curl) se permite a propósito (contrato §3.1) y queda limitado por honeypot/rate limit.

### 3.3 Rate limiting
Tres buckets atómicos en BD (`throttle.ts:15-22`): `gap` 60 s, `ip` 5/10 min, `email` 3/h. Los buckets se consumen en orden y un rechazo no gasta el siguiente; `hits` se acota a 1000 para no romper el `CHECK`; `retry_after_seconds` nunca baja de 1. El *fail-open* ante error de BD es una decisión razonable (el mensaje vale más que el contador) y queda documentada.

**Riesgos:** (a) la clave de IP depende de la cabecera (REV-16); (b) el bucket de email es un SHA-256 sin pepper (dictionary attack si se filtra la tabla); (c) `/api/health` hace `SELECT 1` sin límite (REV-31).

### 3.4 Errores, enumeración y fugas
- Catálogo cerrado; `requestId` opaco; `retryAfterSeconds` solo donde toca.
- No hay endpoints de lectura, así que no hay enumeración de mensajes.
- `duplicate: true` revela que una clave existe; con UUID de 128 bits es irrelevante.
- El health expone `version` y booleanos; nada de configuración.
- Los 5xx no incluyen stack ni mensaje interno (`contact.ts:439-447`).

### 3.5 Timeouts y disponibilidad
El contrato promete `503` antes del límite de 10 s; la implementación solo acota el correo con el deadline (REV-03). El cron tiene el mismo patrón: presupuesto de 8 s para reintentos, pero la purga previa no está acotada (`api/cron/maintenance.ts:29,91-95`).

---

## 4. CSP y cabeceras

### 4.1 Sitio estático (`deploy/.htaccess:92-132`)
| Directiva | Valor | Comentario |
|---|---|---|
| `default-src` | `'self'` | Correcto para un sitio sin terceros. |
| `script-src` | `'self'` + hashes SHA-256 por build | Sin `unsafe-inline`; `postbuild` calcula los hashes de los scripts inline del SSG y falla si no hay ninguno (`scripts/postbuild.ts:94-115`). `verify:build` comprueba que cada script inline tiene su hash (`verify-build.ts:127-147`). |
| `style-src` | `'self'` | Coherente con `beastiesOptions: false` (`vite.config.ts:21-25`) y sin `<style>`/`style=` en el HTML. |
| `img-src` / `font-src` | `'self' data:` / `'self'` | Fuente autohospedada. |
| `connect-src` / `form-action` | `'self' https://api.[DOMINIO]` | Cubre fetch y el POST del formulario (incluida la redirección 303 a `'self'`). |
| `frame-ancestors` / `frame-src` / `base-uri` / `object-src` / `worker-src` | `'none'` / `'none'` / `'self'` / `'none'` / `'none'` | Anti-clickjacking y anti-base-tag. |
| `upgrade-insecure-requests` | presente | — |

Coherencia verificada por lectura: `index.html:18` carga `theme-init.js` externo (no inline), no hay handlers `on*=` en JSX (búsqueda sin resultados), y el único HTML inline generado por el SSG es el script de arranque, cubierto por hash.

**Footgun ya identificado:** `scripts/release-htaccess.mjs` copia la plantilla **sin hashes**; si un operador lo ejecuta tras el build, `verify:build` fallaría (no se publicaría) pero el artefacto quedaría inválido hasta reconstruir. `docs/devops/` ya lo marca como obsoleto (05-checklist:37); la deuda es borrar el script (no es un hallazgo nuevo, se registra como desfase confirmado).

### 4.2 API (`vercel.json:16-28`)
`X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Cross-Origin-Resource-Policy: same-site`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, HSTS y `Cache-Control: no-store`. Adecuado para respuestas JSON y para el HTML mínimo del no-JS (que no usa scripts ni estilos). No hay `Access-Control-Allow-Credentials`.

### 4.3 Carencias menores
- HSTS sin `includeSubDomains` (ADR lo asume; el API tiene la suya).
- No hay `Content-Security-Policy-Report-Only`/reporte (innecesario en el MVP).
- El HTML de error del API no define `form-action`/`base-uri`, pero no contiene formularios ni `<base>`.

---

## 5. Secretos y cadena de suministro

| Control | Estado | Evidencia |
|---|---|---|
| Sin secretos en el repositorio | ✅ | `.env.example` solo placeholders (`[SECRETO]`, `[DOMINIO]`); `.gitignore` ignora `.env`, `.env.*` (con excepción de `.env.example`), `*.local`; ningún valor real en `docs/` ni en logs. |
| Un único lector de entorno | ✅ | `api/_lib/config.ts` (comentario y estructura); `ConfigError` lista **nombres**, nunca valores. |
| Secretos fuera del frontend | ✅ | Solo variables `VITE_SITE_URL`/`VITE_API_BASE_URL` (públicas) llegan al bundle; `verify:build` busca `postgres://`, `sk_live_`, `re_` y `DATABASE_URL`. |
| Escaneo del artefacto | ⚠️ Parcial | Solo `index.html` (REV-13); la checklist hace un `Select-String` manual sobre `dist/`. |
| Errores de infraestructura sanitizados | ✅ | `db.ts:58-60` no propaga el error del driver; `migrate.ts:34-42` redacta cadenas de conexión y `Bearer`; `email.ts:104-107` no lee el cuerpo de error del proveedor. |
| Acciones de CI | ✅ | Fijadas por SHA, `permissions: contents: read`, `persist-credentials: false`, sin secretos en el workflow (`ci.yml:19-21,47-49`). |
| Dependencias | ⚠️ | Árbol pequeño y `npm ci`; `npm audit` no bloqueante (D-26); `critters` deprecado y sin uso; `markdown-it` sin uso (REV-20). |
| Permisos de BD | ⚠️ Documentado, no verificable | `api/README.md:80-82`: `SELECT/INSERT/UPDATE/DELETE` sobre 2 tablas y DDL solo en migraciones; `ALTER ROLE statement_timeout`. Confirmar en Neon. |

---

## 6. Privacidad: datos, flujo y retención

### 6.1 Inventario de datos personales

| Dato | Dónde | Finalidad | Retención | Acceso |
|---|---|---|---|---|
| Nombre, email, motivo, servicio, mensaje | `contact_messages` | Responder al contacto | 12 meses (`created_at`); 30 días tras supresión | Autor (consola SQL) |
| Consentimiento (`consent_at` servidor, `consent_version`) | `contact_messages` | Evidencia del consentimiento | Igual que el mensaje | Autor |
| Estado de notificación (`notified_at`, `notification_attempts`, `notification_error_code`) | `contact_messages` | Operación/reintentos | Igual que el mensaje | Autor |
| HMAC de IP (32 hex, pepper) | `contact_throttle` | Antispam | ≤ 1 h desde el último uso | Autor (irreversible sin pepper) |
| SHA-256 del email (32 hex) | `contact_throttle` | Antispam | ≤ 1 h | Autor (atacable por diccionario) |
| Preferencia de tema | `localStorage` del visitante | UX | Hasta que la borre | Visitante |
| IP/User-Agent de la petición | Logs de la plataforma (Vercel) | Operación/seguridad | Según Vercel | Proveedor |
| Nombre, email, mensaje | Correo de notificación (Resend → buzón del autor) | Aviso al autor | Según el buzón/Resend | Autor + Resend |

**No** se almacena IP ni User-Agent en `contact_messages`; no hay cookies, analítica ni terceros de seguimiento (D-04), coherente con la política y con `docs/design/tokens` (sin scripts externos).

### 6.2 Minimización y finalidad
El formulario pide nombre, email, motivo, mensaje y (opcional) servicio; no pide teléfono, documento ni datos sensibles (US-12). `serviceId` se anula si el motivo no es freelance (`contact-service.ts:144-145`). La finalidad declarada (responder y demostrar consentimiento) coincide con el uso real.

### 6.3 Retención y supresión
Coherente en tres capas: política `12 meses` (`src/content/privacy.ts:23,41`), ADR-012 (`04-adrs.md:276-280`) y purga SQL (`contact-service.ts:83-94`, `db/maintenance/purge.sql:10-18`). La supresión a solicitud usa `deleted_at` + borrado físico ≤ 30 días; el cron diario la ejecuta. El borrado inmediato manual está documentado. `contact_throttle` se purga por `expires_at` y se autolimita a ~1 h tras el último uso (el ADR-012 §3 dice "24 h"; el modelo de datos aclara "24 h desde `expires_at`, máximo 1 h tras uso", `02-modelo-datos.md:305`).

### 6.4 Consentimiento versionado
Checkbox vacío por defecto, obligatorio en cliente y servidor (`consent: z.literal(true)`); el servidor guarda `consent_at = now()` (reloj del servidor) y `consent_version` = `policyVersion` recibido. La política se abre en pestaña nueva con aviso accesible (D-20). Correcto salvo la integridad del versionado (REV-29).

### 6.5 Terceros y transferencia internacional
Procesadores: **Hostinger** (estáticos), **Vercel** (API y logs), **Neon** (BD), **Resend** (correo). La política los menciona de forma genérica ("alojamiento, base de datos y envío de correo") pero **no** identifica proveedores ni aborda la posible transferencia internacional (REV-30). No hay rastreadores, píxeles, fuentes externas ni CDN de terceros.

### 6.6 Derechos del titular
La política enumera acceso, corrección, supresión y revocación, y remite a un canal de contacto. El canal y el responsable están en `[PENDIENTE]` (condición de contenido, no defecto de código). El procedimiento de supresión está documentado en `db/maintenance/purge.sql:26-28` y en la checklist.

---

## 7. Hallazgos de seguridad/privacidad (además de los de `01`)

Las siguientes filas amplían la numeración de `01-revision-codigo.md`.

| ID | Severidad | Archivo:línea | Hallazgo | Corrección sugerida | Verificación |
|---|---|---|---|---|---|
| **REV-29** | Minor | `api/contact.ts:268-279`, `src/content/privacy.ts:8` | El servidor **no comprueba** que `policyVersion` corresponda a la versión vigente: solo valida el formato `YYYY-MM-DD`. La evidencia del consentimiento depende de lo que declare el cliente (un cliente manipulado puede registrar una versión falsa o antigua). | Añadir la versión vigente al contrato del servidor (variable/config o constante compartida) y rechazar con `422 invalid_value` una versión distinta; o registrar además la versión desde el servidor. | Test con `policyVersion: "2020-01-01"` → 422; con la vigente → 200 y fila con la versión correcta. |
| **REV-30** | Minor (legal) | `src/content/privacy.ts:31,36`, proveedores en `docs/architecture/01-stack.md` | La política no informa de la **transferencia internacional** de datos a procesadores fuera de Colombia (Vercel, Neon, Resend) ni de las garantías aplicables; Ley 1581/Decreto 1377 lo exigen para transferencias a países sin nivel adecuado. | Redactar el apartado de transferencias/encargados (con asesoría legal) y enlazar la política de cada proveedor; si aplica, recabar autorización expresa. | Revisión legal de `/privacidad` contra el flujo real de datos. |
| **REV-31** | Minor | `api/health.ts:50-57,87-101`; `api/contact.ts:233-341` | `/api/health` ejecuta un `SELECT 1` **sin rate limit** y `/api/contact` solo limita tras validar: una fuente puede consumir invocaciones/consultas sin autenticarse (coste/cuota en capa gratuita). No hay bypass de datos, solo disponibilidad/coste. | Rate limit ligero a nivel de plataforma (Vercel WAF/firewall rules) o un bucket barato previo; cachear el health unos segundos; documentar el límite de la capa gratuita. | Prueba de carga ligera (p. ej. 50 req/s durante 1 min) y observar 429/cuota; revisar reglas de firewall de Vercel. |

---

## 8. Riesgos aceptados / pendientes de verificación

1. **SHA-256 de email sin pepper** en `contact_throttle`: si la tabla se filtra, un atacante con una lista de correos puede confirmar cuáles enviaron mensajes en la última hora. Impacto bajo y acotado en el tiempo; es la decisión del contrato (`03-contratos-api.md:66`). Se documenta como riesgo aceptado.
2. **IP en logs de la plataforma:** aunque la aplicación no registre IP/UA, Vercel sí las registra en sus logs operativos. La política dice "no se registran direcciones IP ni agentes de usuario crudos" pensando en la aplicación; conviene matizar que el proveedor de hosting mantiene logs técnicos (relacionado con REV-30).
3. **Throttle fail-open:** si `contact_throttle` falla pero la BD principal responde (p. ej., permisos sobre esa tabla), el spam no se limita. Es una decisión explícita (`contact.ts:334-341`), no un defecto; verificar que el rol de BD tiene permisos sobre ambas tablas.
4. **Permisos mínimos de BD** y **`statement_timeout`**: documentados en `api/README.md:80-82`; no verificables desde el repositorio. Comprobar en Neon antes del release.
5. **`npm audit`:** no bloquea en CI (D-26); el riesgo de un CVE en runtime se mitiga solo en la checklist manual.
6. **Resultados declarados:** Lighthouse 1.00 y 189 tests no se reprodujeron en esta sesión.

---

## 9. Conclusión

El diseño de seguridad es **proporcionado y sólido para el alcance**: sin sesiones ni cookies, validación de servidor como autoridad, SQL parametrizado, CORS cerrado, rate limit en BD, logs sin PII, CSP estricta con hashes por build y secretos fuera del repositorio y del bundle. No encontré vulnerabilidades explotables demostrables (inyección, XSS reflejado, CSRF, SSRF, acceso indebido, fuga de secretos).

Las brechas relevantes son de **contrato y de profundidad de defensa**, no de explotación directa:

- **Majors:** REV-01 (idempotencia/timeout de cliente → duplicados), REV-03 (timeouts de BD → `503` prometido no garantizado), REV-04 (gates de release circulares). REV-02 es accesibilidad, no seguridad.
- **Minors de seguridad/privacidad:** REV-07, REV-08, REV-13, REV-16, REV-17, REV-22, REV-29, REV-30, REV-31.
- **Nits:** REV-27.

Con REV-01/03/04 corregidos y los minors de privacidad (REV-08, REV-29, REV-30) y configuración (REV-07, REV-13, REV-17) cerrados, el apartado de seguridad quedaría en condiciones de **APROBADO CON OBSERVACIONES**, sujeto a la verificación en producción de cabeceras, permisos de BD y monitorización.

**Veredicto global (coordinado con `01-revision-codigo.md`): CAMBIOS REQUERIDOS** — 0 bloqueantes, 4 majors, 23 minors, 6 nits.
