# 03 · Contratos del API

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.1 · **Fecha:** 2026-12-13
**Autor:** `arquitecto` · **Estado:** propuesto
**Vinculante para:** `frontend`, `backend`, `qa`, `devops`, `revisor`.
**Referencias:** REQ-07, REQ-11, REQ-12, NFR-04, NFR-05, NFR-08, US-07, US-11, US-12, D-07, P-04, P-05, RG-03, RG-04.

> **Revisión 1.1 (2026-12-13) — la implementación se alinea con el contrato, no al revés.** Cambios respecto a 1.0, todos ya presentes en `api/`:
>
> 1. **Presupuestos de tiempo por ruta** (§3.3, §7.2): contacto **9 s**, salud **2 s**, cron **8 s**. El deadline se comprueba **antes de cada dependencia** y su agotamiento responde `503 service_unavailable` con `Retry-After`, nunca una función truncada.
> 2. **`POLICY_VERSION` opcional** (§4): si la variable existe en el servidor y no coincide con el `policyVersion` recibido → `422`, `field: policyVersion`, `code: invalid_value`.
> 3. **Precedencia de IP** para el rate limit y **rate limit de `/api/health`** (60/min por IP, bucket propio, `429` con `Retry-After`, fail-open) — nueva §3.4 y matriz §2.
> 4. **Catch-all `/api/*`** (§2, §9): implementado en `api/[...path].ts`; devuelve `404 not_found` con envoltura `ApiFailure`, cabeceras de seguridad, `Vary: Origin` y CORS si el origen está permitido.
> 5. **Correo degradado** (§3.5): sin clave, remitente o destinatario no se llama al proveedor; el mensaje se persiste con `notified_at NULL` y `notification_error_code = email_not_configured`.
> 6. **Constantes sin Zod en el navegador** (§10): `shared/contact-constants.ts` es lo único que importa el frontend; `shared/contact-contract.ts` (esquemas) es de build y servidor.
>
> Los `code`, los límites y los mensajes **no cambian** en esta revisión.

> Este documento y `shared/contact-contract.ts` son la **misma verdad**: el archivo TypeScript es la fuente ejecutable (validación y tipos), este documento es su espejo normativo y legible. Un cambio en los límites, enums o códigos requiere actualizar ambos y este archivo primero.

---

## 1. Estilo y superficie

| Aspecto | Decisión |
|---|---|
| Estilo | REST sobre HTTPS, JSON `application/json; charset=utf-8`, respuestas siempre con envoltura `{ ok, data }` / `{ ok: false, error }` |
| Base URL | `https://api.[DOMINIO]` (subdominio propio por CNAME a Vercel; alternativa documentada `https://[PROYECTO].vercel.app`) |
| Rutas | `/api/contact`, `/api/health`, `/api/cron/maintenance`; cualquier otra ruta bajo `/api/` responde `404 not_found` (catch-all) |
| Versionado | Sin prefijo de versión en el MVP. Cambios aditivos no rompen; un cambio incompatible vive en `/api/v2/*` y se mantiene la v1 el tiempo del despliegue conjunto (mismo repositorio, mismo release) |
| Autenticación | **Ninguna** para el público: el formulario es anónimo por diseño (REQ-18 fuera de alcance). El endpoint de mantenimiento usa `Authorization: Bearer [CRON_SECRET]` |
| Cookies / sesiones | **No se usan**. Sin `Set-Cookie`, sin `credentials: 'include'` |
| PII en respuestas | Sólo `submissionId` (UUID opaco) y `receivedAt`. Nunca se devuelve el contenido enviado |

**Regla de oro:** el API sólo atiende el formulario, el healthcheck y la purga programada. Cualquier ruta nueva (listar mensajes, CMS, auth) está fuera de alcance y requiere `producto` + `lead`.

---

## 2. Matriz de endpoints

| Método | Ruta | Auth | Entrada | Salida (éxito) | Errores posibles |
|---|---|---|---|---|---|
| `POST` | `/api/contact` | Ninguna (origen + rate limit) | JSON o `application/x-www-form-urlencoded` (16 KB máx.) | `200` `ContactSuccess` | `400`, `403`, `413`, `415`, `422`, `429`, `500`, `503` |
| `OPTIONS` | `/api/contact` | Ninguna | — | `204` + cabeceras CORS | `403` (origen no permitido) |
| `GET` | `/api/health` | Ninguna | — | `200` `HealthSuccess` | `403`, `429`, `503` |
| `HEAD` | `/api/health` | Ninguna | — | `200` (sin cuerpo) | `403`, `429`, `503` |
| `OPTIONS` | `/api/health` | Ninguna | — | `204` + cabeceras CORS | `403` (origen no permitido) |
| `GET` | `/api/cron/maintenance` | `Bearer [CRON_SECRET]` | — | `200` `MaintenanceSuccess` | `401`, `403`, `500`, `503` |
| Cualquiera | `/api/contact`, `/api/health`, `/api/cron/maintenance` | — | — | — | `405` con `Allow` |
| Cualquiera | Cualquier otra ruta bajo `/api/` | Ninguna | — | — | `404` `not_found` (`403` si el `Origin` no está permitido) |

No existen endpoints de lectura de mensajes (ni públicos ni autenticados): el autor consulta la base de datos directamente (ADR-012).

**Catch-all `/api/*` (implementado en `api/[...path].ts`):** una ruta desconocida bajo `/api/` no la responde la plataforma con un 404 vacío, sino este handler, que mantiene el contrato: `404` con `ApiFailure`, `X-Request-Id`, `Cache-Control: no-store`, `nosniff`, `Referrer-Policy`, `Vary: Origin` y eco CORS si el origen está permitido. Nunca refleja la ruta pedida ni la registra en logs. `HEAD` devuelve el mismo estado sin cuerpo; si la configuración del entorno está incompleta, igualmente responde el `404` (no un `500`).

---

## 3. Seguridad y límites de confianza

### 3.1 CORS

| Cabecera | Valor |
|---|---|
| `Access-Control-Allow-Origin` | Eco del `Origin` si pertenece a `ALLOWED_ORIGINS` (`https://[DOMINIO]`, `https://www.[DOMINIO]`, `http://localhost:5173` sólo en dev). Nunca `*` |
| `Access-Control-Allow-Methods` | `POST, OPTIONS` (contacto); `GET, HEAD, OPTIONS` (salud) |
| `Access-Control-Allow-Headers` | `Content-Type, Idempotency-Key, Accept` |
| `Access-Control-Max-Age` | `600` |
| `Access-Control-Allow-Credentials` | **No se emite** (sin cookies) |
| `Vary` | `Origin` siempre (evita cachés cruzadas) |

Regla de origen: si la petición trae `Origin` y **no** está en la lista → `403 forbidden_origin` y no se procesa. Si no trae `Origin` (curl, monitor, formulario sin JS en algunos navegadores) se permite, y la defensa recae en honeypot + rate limit + validación.

### 3.2 Antispam (ADR-006) — sin CAPTCHA

| Control | Implementación | Respuesta |
|---|---|---|
| **Honeypot** | Campo `website` oculto (`aria-hidden`, `tabindex=-1`, `autocomplete=off`). Si llega no vacío → **se descarta silenciosamente** | `200` con cuerpo de éxito, sin persistir ni notificar |
| **Tiempo de formulario** | Campo `formElapsedMs` (ms entre montaje y envío). Si existe y es `< 2500` → tratado como bot | Igual que honeypot (descarte silencioso) |
| **Rate limit por IP** | Bucket `ip:<hmac>`: 5 envíos/10 min, mínimo 60 s entre envíos | `429` `rate_limited` |
| **Rate limit por email** | Bucket `email:<sha256>`: 3 envíos/hora | `429` `rate_limited` |
| **Validación estricta** | Zod en servidor con límites exactos de §4 | `422` `validation_error` |
| **Idempotencia** | `Idempotency-Key` + índice único en BD | `200` con `duplicate: true` |

Un humano que pulsa "enviar" dos veces rápido recibe `429` con `retryAfterSeconds` (mensaje "espera un momento"), no un error genérico (US-07).

**Contrato del descarte silencioso:** ante honeypot relleno o `formElapsedMs` sospechoso, el servidor responde `200` con un cuerpo de éxito sintácticamente válido (`submissionId` UUID generado al vuelo pero **no persistido**, `receivedAt` actual, `duplicate: false`). No se guarda fila, no se envía correo y no se registra el contenido. Para el bot la respuesta es indistinguible de un envío real; para el operador no existe ningún dato que borrar.

### 3.3 Otras defensas

- **Tamaño máximo de cuerpo:** 16 KB → `413 payload_too_large`.
- **Tipo de contenido:** sólo `application/json` y `application/x-www-form-urlencoded` → `415 unsupported_media_type`.
- **Sin reflexión de entrada:** los mensajes de error son de un catálogo fijo; nunca se repite el valor enviado.
- **SQL parametrizado:** toda consulta usa parámetros; prohibido concatenar (regla de revisión).
- **Presupuesto de tiempo:** ver §7.2. Cada ruta lleva su propio *deadline* (contacto 9 s, salud 2 s, cron 8 s) que se comprueba **antes de cada dependencia**; si se agota, se responde `503 service_unavailable` con `Retry-After`, nunca una respuesta truncada por `maxDuration`.
- **Redacción de logs:** `log.ts` sólo acepta campos de lista blanca; `name`, `email`, `message` no son logueables (regla ESLint `no-console` + revisión).

### 3.4 Resolución de IP y rate limit (normativo)

La IP sólo se usa como **clave de bucket** (HMAC truncado, sin persistir la dirección). Orden de precedencia, fijo y vinculante:

| Orden | Cabecera | Regla |
|---|---|---|
| 1 | `X-Real-IP` | Si contiene una IP única y válida |
| 2 | `X-Forwarded-For` | **Primer valor válido** de la lista (el cliente original, no el salto intermedio) |
| 3 | `X-Vercel-Forwarded-For` | IP única válida |
| 4 | `CF-Connecting-IP` | IP única válida (si algún día hay CDN delante) |
| 5 | — | `unknown` |

Cada candidato se valida con `net.isIP` (IPv4/IPv6); un valor malformado o inyectado **se descarta** y se pasa al siguiente en lugar de convertirse en la clave del bucket. `unknown` agrupa a todos los clientes no identificables en un mismo bucket: es la degradación aceptada frente a confiar en un valor no verificable.

**Buckets:**

| Bucket | Clave | Ventana | Límite | Respuesta |
|---|---|---|---|---|
| Intervalo mínimo | `ip:gap:<hmac32>` | 60 s | 1 | `429` |
| Formulario por IP | `ip:<hmac32>` | 10 min | 5 | `429` |
| Formulario por email | `email:<sha256>` | 1 h | 3 | `429` |
| **Salud por IP** | `health:ip:<hmac32>` | 60 s | 60 | `429` con `Retry-After` |

El bucket de salud es **independiente** del formulario: un monitor cada 3–5 min consume una fracción mínima y un visitante nunca agota la cuota del monitor (ni al revés). Su contador tiene un timeout corto (500 ms) y **fail-open**: si el contador falla, `/api/health` sigue respondiendo el estado real (un contador caído no debe ocultar una base de datos caída). El `403 forbidden_origin` se evalúa **antes** del rate limit.

### 3.5 Correo no configurado (arranque degradado)

Si `EMAIL_DRIVER=resend` pero falta la clave, el remitente o el destinatario, **no se llama al proveedor**. El mensaje ya está persistido (el correo es posterior al `COMMIT`):

- La respuesta al visitante sigue siendo `200` con `duplicate: false`: su mensaje está guardado.
- La fila queda con `notified_at NULL` y `notification_error_code = email_not_configured` (código interno, sin PII).
- El cron diario reintenta hasta 5 veces; mientras falte configuración, cada intento vuelve a dejar el mismo código. Al corregir las variables, el siguiente ciclo notifica.
- `/api/health` reporta `email: "missing"` y `status: "degraded"` (nunca expone qué variable falta).
- En desarrollo, `EMAIL_DRIVER=log` no entrega y se reporta como `missing` en el health; en el flujo de contacto marca el envío como realizado sin proveedor (sólo local).

Este comportamiento es **contractual**: `backend` no debe convertir un fallo de correo en `5xx` para el visitante, y `devops` detecta la degradación por el healthcheck, no por mensajes perdidos.

---

## 4. Validación de entrada (normativa)

| Campo | Tipo | Obligatorio | Regla | Código de error de campo |
|---|---|---|---|---|
| `name` | `string` | Sí | `trim`; 2–80 caracteres; sin `<` ni `>` | `required`, `too_short`, `too_long`, `invalid_characters` |
| `email` | `string` | Sí | `trim`; ≤ 254; formato pragmático RFC 5322 (`/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/`); sin espacios | `required`, `invalid_format`, `too_long` |
| `reason` | `'job' \| 'freelance' \| 'other'` | Sí | Valor exacto del enum | `required`, `invalid_value` |
| `serviceId` | `string \| null` | No | `^[a-z0-9][a-z0-9-]{0,63}$`; sólo si `reason = 'freelance'` (si llega con otro motivo se ignora, no es error) | `invalid_format`, `too_long` |
| `message` | `string` | Sí | `trim`; 20–2000 caracteres | `required`, `too_short`, `too_long` |
| `consent` | `true` (literal) | Sí | Debe ser exactamente `true` | `consent_required` (código de campo `consent`) |
| `policyVersion` | `string` | Sí | `^\d{4}-\d{2}-\d{2}$`; proviene de `src/content/privacy.ts`. Si el servidor define `POLICY_VERSION` y no coincide → error de campo `invalid_value` | `required`, `invalid_format`, `invalid_value` |
| `website` | `string` | No | Honeypot: debe llegar vacío o ausente | — (descarte silencioso) |
| `formElapsedMs` | `number` | No | Entero 0…86 400 000 | — (señal antispam) |
| `Idempotency-Key` (cabecera) | `string` | No | `^[A-Za-z0-9_-]{8,64}$`; si está vacía se ignora | `invalid_format` (→ `400`) |

Notas vinculantes:

1. **El cliente valida con el mismo esquema**, pero el servidor es la autoridad (US-07).
2. **Esquema estricto:** los campos desconocidos **se rechazan** (`422`, `field: "body"`, `code: "invalid_value"`), no se ignoran en silencio. Evita que un cambio del cliente pase sin actualizar el contrato.
3. **El formulario pre-renderizado no debe contener un `Idempotency-Key` fijo**: se genera en el cliente en el montaje (`crypto.randomUUID()`), de lo contrario todos los visitantes compartirían clave.
4. La validación de email no hace *MX lookup* (coste y latencia); el rebote se gestiona en el buzón.
5. **Coerción en la rama urlencoded:** los valores llegan como texto. `consent` se acepta como `"true"`, `"on"` o `"1"` (cualquier otro valor → `consent_required`); `formElapsedMs` se convierte a entero (`NaN` → se descarta el campo, no es error); los campos vacíos (`""`) se tratan como ausentes (`required`). `qa` debe cubrir ambos formatos con los mismos casos.
6. **`POLICY_VERSION` es opcional y actúa como autoridad de la versión vigente.** Si la variable **no** está definida, sólo se valida el formato (comportamiento de 1.0). Si está definida en el servidor y el `policyVersion` recibido no coincide: `422`, `fields: [{ field: "policyVersion", code: "invalid_value" }]`. Una `POLICY_VERSION` malformada **impide el arranque** del handler (`ConfigError` → `503`), no se ignora: es un control de privacidad y un error de dedo debe verse en el healthcheck. Es un despliegue de configuración, nunca un valor que el cliente pueda relajar.
7. **Longitud por puntos de código:** además de Zod, el servidor revalida `name` y `message` por *code points* antes de persistir, porque la base cuenta caracteres y Zod cuenta unidades UTF-16; una entrada con pares subrogados devuelve `422` (`too_short`) en lugar de violar un `CHECK`.

---

## 5. Catálogo de errores

Formato único de error:

```json
{
  "ok": false,
  "error": {
    "code": "validation_error",
    "message": "Revisa los campos marcados.",
    "requestId": "5f0f6a52-2c5f-4f3e-9a37-3f1a1a1a1a1a",
    "retryAfterSeconds": 42,
    "fields": [
      { "field": "message", "code": "too_short", "message": "El mensaje debe tener al menos 20 caracteres." }
    ]
  }
}
```

`fields` sólo aparece en `422`. `retryAfterSeconds` sólo en `429` y `503`.

| HTTP | `code` | Mensaje `es-CO` por defecto | Reintentable | Causa |
|---|---|---|---|---|
| `400` | `malformed_body` | "No pudimos leer el formulario. Recarga la página e inténtalo de nuevo." | Sí (tras recargar) | JSON inválido o `Idempotency-Key` con formato incorrecto |
| `403` | `forbidden_origin` | "Esta petición no está permitida." | No | `Origin` fuera de la lista |
| `405` | `method_not_allowed` | "Método no permitido." | No | Verbo no soportado (incluye cabecera `Allow`) |
| `404` | `not_found` | "Recurso no encontrado." | No | Ruta inexistente bajo `/api/` |
| `413` | `payload_too_large` | "El contenido enviado es demasiado grande." | No | Cuerpo > 16 KB |
| `415` | `unsupported_media_type` | "Formato de contenido no soportado." | No | `Content-Type` distinto de JSON/urlencoded |
| `422` | `validation_error` | "Revisa los campos marcados." | Sí (corrigiendo) | Campos inválidos o faltantes |
| `422` | `consent_required` | "Necesitamos tu consentimiento para tratar los datos del formulario." | Sí | `consent !== true` |
| `429` | `rate_limited` | "Espera un momento antes de volver a enviar." | Sí (`Retry-After`) | Límite por IP, email, intervalo mínimo o salud (60/min) |
| `500` | `internal_error` | "Algo falló en nuestro lado. Escríbenos por correo." | Sí (una vez) | Error no previsto |
| `503` | `service_unavailable` | "El formulario no está disponible ahora mismo. Escríbenos por correo." | Sí (`Retry-After`) | Base de datos caída, configuración incompleta, mantenimiento o **presupuesto de tiempo agotado** (`deadline_exceeded`) |
| `401` | `unauthorized` | "No autorizado." | No | Sólo `/api/cron/maintenance` |

Códigos de campo (`fields[].code`): `required`, `too_short`, `too_long`, `invalid_format`, `invalid_value`, `invalid_characters`, `consent_required`.

**Los `code` son estables y no se traducen.** `message` es un valor por defecto en español; el frontend puede sustituirlo por su propio microcopy usando `code` (nunca al revés).

---

## 6. Cabeceras de respuesta

| Cabecera | En | Valor |
|---|---|---|
| `Content-Type` | Todas | `application/json; charset=utf-8` o `text/html; charset=utf-8` (rama sin JS) |
| `Cache-Control` | Todas | `no-store` |
| `X-Request-Id` | Todas | UUID v4 de la petición (= `error.requestId`) |
| `X-Content-Type-Options` | Todas | `nosniff` |
| `Referrer-Policy` | Todas | `no-referrer` |
| `Retry-After` | `429`, `503` | Segundos |
| `Allow` | `405` | Verbos permitidos |
| `Access-Control-*` | Todas (si origen permitido) | Ver §3.1 |
| `Location` | `303` (rama sin JS) | `https://[DOMINIO]/contacto/gracias/` |

---

## 7. Idempotencia, timeouts y reintentos

### 7.1 Idempotencia

- Cliente web: genera `Idempotency-Key` (`crypto.randomUUID()`) al montar el formulario y **la reutiliza** en reintentos del mismo envío.
- Servidor: intenta insertar con `on conflict (idempotency_key) do nothing`; si no inserta, busca la fila existente y responde `200` con el mismo `submissionId` y `duplicate: true`. No se reenvía correo.
- Sin cabecera: la petición se procesa sin deduplicación (documentado; el formulario siempre la envía).
- Ventana de deduplicación: indefinida en la práctica (el índice único persiste), suficiente porque la clave es un UUID por envío.

### 7.2 Timeouts y reintentos

| Lado | Regla |
|---|---|
| Cliente | `AbortController` a 10 s. Reintento: **sólo** ante error de red/timeout y **con la misma** `Idempotency-Key`, máximo 1 reintento manual (botón), nunca automático en bucle |
| Función | `maxDuration: 10` s es el límite de la plataforma. Cada ruta declara un **deadline por debajo**: contacto **9 s**, salud **2 s**, cron **8 s** |
| Servidor → DB | `statement_timeout` 5 s, recortado al tiempo que quede del deadline |
| Servidor → correo | 5 s, recortado al tiempo restante; si ya no queda presupuesto, no se intenta |
| Salud → DB | `SELECT 1` con 1,5 s dentro del deadline de 2 s |
| Salud → contador de rate limit | 500 ms, **fail-open** |
| Cron | purga y reintentos comparten el deadline de 8 s; si se agota, las filas pendientes quedan para el siguiente ciclo (respuesta parcial, no `503`) |

**Semántica del deadline (vinculante):** el presupuesto se comprueba **antes de cada dependencia** (`assertAlive`), no sólo antes del correo. Si no queda tiempo, el handler responde `503 service_unavailable` con `Retry-After: 60` y registra `request.deadline_exceeded`; nunca deja que la plataforma corte la función sin respuesta.

Dos matices que `backend` no debe alterar:

- **Después del `COMMIT`** un presupuesto agotado sólo puede omitir la notificación: el mensaje está guardado y el cron lo reintenta. Nunca convierte un envío aceptado en error.
- **Antes del `COMMIT`** un presupuesto agotado sí aborta: mejor un `503` reintentable que una escritura a medias.

---

## 8. Rama sin JavaScript (progressive enhancement)

El formulario se pre-renderiza como `<form method="post" action="https://api.[DOMINIO]/api/contact" enctype="application/x-www-form-urlencoded">`. Con JS se intercepta y se envía JSON. Sin JS:

| Caso | Respuesta del servidor | Efecto en el navegador |
|---|---|---|
| Envío válido | `303 See Other` → `https://[DOMINIO]/contacto/gracias/` | Navega a la página estática de confirmación (`noindex`) |
| Validación fallida | `422` + documento HTML mínimo (título + lista de errores del catálogo) | El visitante ve el motivo; puede volver atrás sin perder datos del navegador |
| Honeypot rellenado | `303` a `/contacto/gracias/` | Descarte silencioso |
| Rate limit | `429` + HTML mínimo con tiempo de espera | Mensaje "espera un momento" |
| Servicio caído | `503` + HTML mínimo con el email alternativo | Canal alternativo (US-11) |

El HTML de error **no** incluye valores enviados ni datos personales. Se selecciona por `Accept`/`Content-Type`: si el cuerpo es urlencoded o `Accept` incluye `text/html`, se responde HTML; en cualquier otro caso, JSON.

> **Requisito de CSP:** `form-action` debe incluir el origen del API **y** `'self'`, porque algunos navegadores validan también el destino de la redirección `303` posterior al envío. Si el sitio se sirve con `www`, `'self'` cubre ese origen; el subdominio del API debe estar listado explícitamente.

---

## 9. Contrato OpenAPI 3.1

```yaml
openapi: 3.1.0
info:
  title: Portfolio Contact API
  version: 1.0.0
  description: |
    API mínima del portafolio. Sólo formulario de contacto, healthcheck y mantenimiento programado.
    Sin autenticación pública, sin cookies, sin lectura de mensajes.
servers:
  - url: https://api.[DOMINIO]
    description: Producción
  - url: http://localhost:3000
    description: Desarrollo local (vercel dev)
tags:
  - name: contact
  - name: ops
paths:
  /api/contact:
    post:
      operationId: submitContact
      summary: Envía un mensaje del formulario de contacto
      tags: [contact]
      parameters:
        - name: Idempotency-Key
          in: header
          required: false
          schema:
            type: string
            pattern: '^[A-Za-z0-9_-]{8,64}$'
          description: Clave de idempotencia generada por el cliente para el envío.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ContactRequest'
            examples:
              valido:
                value:
                  name: "María Fernanda Gómez"
                  email: "maria@example.com"
                  reason: "freelance"
                  serviceId: "landing-page"
                  message: "Hola Sebastián, necesito una landing para mi negocio de café. ¿Tienes disponibilidad este mes?"
                  consent: true
                  policyVersion: "2026-12-01"
                  website: ""
                  formElapsedMs: 42000
          application/x-www-form-urlencoded:
            schema:
              $ref: '#/components/schemas/ContactRequest'
      responses:
        '200':
          description: Mensaje aceptado y persistido (o duplicado detectado por Idempotency-Key)
          headers:
            X-Request-Id:
              schema: { type: string, format: uuid }
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ContactSuccess'
              examples:
                nuevo:
                  value:
                    ok: true
                    data:
                      submissionId: "0b7a2a5e-1f2b-4a4c-9a2e-6f8c1b2d3e4f"
                      receivedAt: "2026-12-13T18:04:11.512Z"
                      duplicate: false
                duplicado:
                  value:
                    ok: true
                    data:
                      submissionId: "0b7a2a5e-1f2b-4a4c-9a2e-6f8c1b2d3e4f"
                      receivedAt: "2026-12-13T18:04:11.512Z"
                      duplicate: true
            text/html:
              schema:
                type: string
                description: Sólo en la rama sin JavaScript (respuesta 303 se usa en su lugar).
        '303':
          description: Envío sin JavaScript aceptado; redirige a la página de confirmación
          headers:
            Location:
              schema: { type: string, format: uri }
        '400':
          $ref: '#/components/responses/BadRequest'
        '403':
          $ref: '#/components/responses/ForbiddenOrigin'
        '405':
          $ref: '#/components/responses/MethodNotAllowed'
        '413':
          $ref: '#/components/responses/PayloadTooLarge'
        '415':
          $ref: '#/components/responses/UnsupportedMediaType'
        '422':
          description: Error de validación o consentimiento ausente
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiError'
              examples:
                validacion:
                  value:
                    ok: false
                    error:
                      code: validation_error
                      message: "Revisa los campos marcados."
                      requestId: "5f0f6a52-2c5f-4f3e-9a37-3f1a1a1a1a1a"
                      fields:
                        - field: message
                          code: too_short
                          message: "El mensaje debe tener al menos 20 caracteres."
                consentimiento:
                  value:
                    ok: false
                    error:
                      code: consent_required
                      message: "Necesitamos tu consentimiento para tratar los datos del formulario."
                      requestId: "5f0f6a52-2c5f-4f3e-9a37-3f1a1a1a1a1a"
                      fields:
                        - field: consent
                          code: consent_required
                          message: "Marca la casilla para continuar."
                politica_desactualizada:
                  value:
                    ok: false
                    error:
                      code: validation_error
                      message: "Revisa los campos marcados."
                      requestId: "5f0f6a52-2c5f-4f3e-9a37-3f1a1a1a1a1a"
                      fields:
                        - field: policyVersion
                          code: invalid_value
                          message: "La versión de la política no es válida."
            text/html:
              schema: { type: string }
        '429':
          $ref: '#/components/responses/RateLimited'
        '500':
          $ref: '#/components/responses/InternalError'
        '503':
          $ref: '#/components/responses/ServiceUnavailable'
    options:
      operationId: contactPreflight
      summary: Preflight CORS
      tags: [contact]
      responses:
        '204':
          description: Origen permitido
          headers:
            Access-Control-Allow-Origin:
              schema: { type: string }
            Access-Control-Allow-Methods:
              schema: { type: string }
            Access-Control-Allow-Headers:
              schema: { type: string }
            Access-Control-Max-Age:
              schema: { type: integer }
            Vary:
              schema: { type: string }
        '403':
          $ref: '#/components/responses/ForbiddenOrigin'

  /api/health:
    get:
      operationId: getHealth
      summary: Estado del servicio
      tags: [ops]
      responses:
        '200':
          description: Servicio operativo
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/HealthSuccess'
        '429':
          $ref: '#/components/responses/RateLimited'
        '503':
          $ref: '#/components/responses/ServiceUnavailable'
    head:
      operationId: headHealth
      summary: Verificación sin cuerpo para monitores
      tags: [ops]
      responses:
        '200':
          description: Operativo
        '429':
          description: Límite de 60 comprobaciones por minuto y por IP
        '503':
          description: No operativo
    options:
      operationId: healthPreflight
      summary: Preflight CORS
      tags: [ops]
      responses:
        '204':
          description: Origen permitido
        '403':
          $ref: '#/components/responses/ForbiddenOrigin'

  /api/cron/maintenance:
    get:
      operationId: runMaintenance
      summary: Purga por retención y reintento de notificaciones
      tags: [ops]
      security:
        - bearerAuth: []
      responses:
        '200':
          description: Ejecución completada
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/MaintenanceSuccess'
        '401':
          description: Secreto ausente o incorrecto
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiError'
        '403':
          $ref: '#/components/responses/ForbiddenOrigin'
        '503':
          $ref: '#/components/responses/ServiceUnavailable'

  /api/{unknown}:
    parameters:
      - name: unknown
        in: path
        required: true
        schema:
          type: string
        description: Cualquier ruta no reconocida bajo /api/
    get:
      operationId: unknownApiGet
      summary: Ruta bajo /api/ no reconocida
      description: |
        Implementado en `api/[...path].ts`. Mantiene el sobre `ApiFailure` con
        `code: not_found`, cabeceras de seguridad, `Vary: Origin` y eco CORS si
        el origen está permitido. No refleja la ruta solicitada. Cualquier otro
        método devuelve el mismo cuerpo con el mismo estado (`HEAD` sin cuerpo).
      tags: [ops]
      responses:
        '403':
          $ref: '#/components/responses/ForbiddenOrigin'
        '404':
          $ref: '#/components/responses/NotFound'
    post:
      operationId: unknownApiPost
      summary: Ruta bajo /api/ no reconocida (cuerpo ignorado)
      tags: [ops]
      responses:
        '403':
          $ref: '#/components/responses/ForbiddenOrigin'
        '404':
          $ref: '#/components/responses/NotFound'

components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer

  schemas:
    ContactRequest:
      type: object
      additionalProperties: false
      required: [name, email, reason, message, consent, policyVersion]
      properties:
        name:
          type: string
          minLength: 2
          maxLength: 80
          pattern: '^[^<>]+$'
        email:
          type: string
          format: email
          maxLength: 254
        reason:
          type: string
          enum: [job, freelance, other]
        serviceId:
          type: [string, 'null']
          pattern: '^[a-z0-9][a-z0-9-]{0,63}$'
          maxLength: 64
        message:
          type: string
          minLength: 20
          maxLength: 2000
        consent:
          type: boolean
          const: true
        policyVersion:
          type: string
          pattern: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          description: |
            Versión de la política aceptada. Si el servidor define POLICY_VERSION
            y no coincide, la respuesta es 422 con field=policyVersion,
            code=invalid_value.
        website:
          type: string
          maxLength: 100
          description: Campo trampa (honeypot). Debe ir vacío.
        formElapsedMs:
          type: integer
          minimum: 0
          maximum: 86400000

    ContactSuccess:
      type: object
      required: [ok, data]
      properties:
        ok:
          type: boolean
          const: true
        data:
          type: object
          required: [submissionId, receivedAt, duplicate]
          properties:
            submissionId:
              type: string
              format: uuid
            receivedAt:
              type: string
              format: date-time
            duplicate:
              type: boolean

    FieldIssue:
      type: object
      required: [field, code, message]
      properties:
        field:
          type: string
          enum: [name, email, reason, serviceId, message, consent, policyVersion, body]
        code:
          type: string
          enum: [required, too_short, too_long, invalid_format, invalid_value, invalid_characters, consent_required]
        message:
          type: string

    ApiError:
      type: object
      required: [ok, error]
      properties:
        ok:
          type: boolean
          const: false
        error:
          type: object
          required: [code, message, requestId]
          properties:
            code:
              type: string
              enum:
                - malformed_body
                - forbidden_origin
                - method_not_allowed
                - not_found
                - payload_too_large
                - unsupported_media_type
                - validation_error
                - consent_required
                - rate_limited
                - internal_error
                - service_unavailable
                - unauthorized
            message:
              type: string
            requestId:
              type: string
              format: uuid
            retryAfterSeconds:
              type: integer
              minimum: 1
            fields:
              type: array
              items:
                $ref: '#/components/schemas/FieldIssue'

    HealthSuccess:
      type: object
      required: [ok, data]
      properties:
        ok:
          type: boolean
          const: true
        data:
          type: object
          required: [status, db, email, version, checkedAt]
          properties:
            status:
              type: string
              enum: [ok, degraded]
            db:
              type: string
              enum: [up, down]
            email:
              type: string
              enum: [configured, missing]
            version:
              type: string
            checkedAt:
              type: string
              format: date-time

    MaintenanceSuccess:
      type: object
      required: [ok, data]
      properties:
        ok:
          type: boolean
          const: true
        data:
          type: object
          required: [purgedMessages, purgedThrottle, notificationsRetried, notificationsFailed]
          properties:
            purgedMessages:
              type: integer
              minimum: 0
            purgedThrottle:
              type: integer
              minimum: 0
            notificationsRetried:
              type: integer
              minimum: 0
            notificationsFailed:
              type: integer
              minimum: 0

  responses:
    BadRequest:
      description: Cuerpo ilegible o cabecera inválida
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
    ForbiddenOrigin:
      description: Origen no permitido
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
    MethodNotAllowed:
      description: Verbo no soportado
      headers:
        Allow:
          schema: { type: string }
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
    PayloadTooLarge:
      description: Cuerpo mayor de 16 KB
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
    UnsupportedMediaType:
      description: Content-Type no soportado
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
    RateLimited:
      description: Límite de peticiones excedido
      headers:
        Retry-After:
          schema: { type: integer }
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
    InternalError:
      description: Error inesperado
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
    ServiceUnavailable:
      description: Dependencia no disponible o presupuesto de tiempo agotado
      headers:
        Retry-After:
          schema: { type: integer }
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
    NotFound:
      description: Ruta inexistente bajo /api/ (catch-all)
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
```

---

## 10. Tipos compartidos TypeScript (contrato ejecutable)

Ubicación: `shared/contact-constants.ts` (constantes sin dependencias, **lo único que importa el navegador**), `shared/contact-contract.ts` (esquemas Zod, build y API) y `shared/api-types.ts` (envolturas).

```ts
// shared/contact-constants.ts — sin dependencias: entra en el bundle del cliente
export const CONTACT_LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
  serviceId: { max: 64 },
  message: { min: 20, max: 2000 },
  bodyBytes: 16 * 1024,
  idempotencyKey: { min: 8, max: 64 },
  minFormElapsedMs: 2500,
} as const;

export const CONTACT_REASONS = ['job', 'freelance', 'other'] as const;
export type ContactReason = (typeof CONTACT_REASONS)[number];

export const SERVICE_ID_PATTERN = '^[a-z0-9][a-z0-9-]{0,63}$';
export const POLICY_VERSION_PATTERN = '^[0-9]{4}-[0-9]{2}-[0-9]{2}$';
export const IDEMPOTENCY_KEY_PATTERN = '^[A-Za-z0-9_-]{8,64}$';
export const EMAIL_PATTERN = '^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$';
export const NAME_FORBIDDEN_CHARS_PATTERN = '^[^<>]+$';

export const CONTACT_FIELDS = [
  'name', 'email', 'reason', 'serviceId',
  'message', 'consent', 'policyVersion', 'body',
] as const;
export type ContactField = (typeof CONTACT_FIELDS)[number];

export const API_ERROR_CODES = [
  'malformed_body', 'forbidden_origin', 'method_not_allowed', 'not_found',
  'payload_too_large', 'unsupported_media_type', 'validation_error',
  'consent_required', 'rate_limited', 'internal_error',
  'service_unavailable', 'unauthorized',
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export const FIELD_ERROR_CODES = [
  'required', 'too_short', 'too_long', 'invalid_format',
  'invalid_value', 'invalid_characters', 'consent_required',
] as const;
export type FieldErrorCode = (typeof FIELD_ERROR_CODES)[number];
```

```ts
// shared/contact-contract.ts — esquemas: build y API; NUNCA se importa desde src/
import { z } from 'zod';
import {
  CONTACT_REASONS, EMAIL_PATTERN, FORM_ELAPSED_MS, NAME_FORBIDDEN_CHARS_PATTERN,
  POLICY_VERSION_PATTERN, SERVICE_ID_PATTERN, WEBSITE_MAX_LENGTH,
} from './contact-constants';

export * from './contact-constants';

export const ContactRequestSchema = z
  .object({
    name: z.string().trim().min(2).max(80).regex(new RegExp(NAME_FORBIDDEN_CHARS_PATTERN)),
    email: z.string().trim().max(254).regex(new RegExp(EMAIL_PATTERN)),
    reason: z.enum(CONTACT_REASONS),
    serviceId: z.string().regex(new RegExp(SERVICE_ID_PATTERN)).max(64).nullish(),
    message: z.string().trim().min(20).max(2000),
    consent: z.literal(true),
    policyVersion: z.string().regex(new RegExp(POLICY_VERSION_PATTERN)),
    website: z.string().max(WEBSITE_MAX_LENGTH).optional(),                 // honeypot
    formElapsedMs: z.number().int().min(FORM_ELAPSED_MS.min).max(FORM_ELAPSED_MS.max).optional(),
  })
  .strict();

export type ContactRequest = z.infer<typeof ContactRequestSchema>;
```

Los esquemas de respuesta completos (`ContactSuccessSchema`, `ApiFailureSchema`, `HealthDataSchema`, `MaintenanceDataSchema`) viven en el mismo archivo y son los que valida `qa`.

```ts
// shared/api-types.ts
import type { ApiErrorCode, ContactField, FieldErrorCode } from './contact-contract';

export type ApiSuccess<T> = { ok: true; data: T };

export type FieldIssue = {
  field: ContactField;
  code: FieldErrorCode;
  message: string;
};

export type ApiFailure = {
  ok: false;
  error: {
    code: ApiErrorCode;
    message: string;
    requestId: string;
    retryAfterSeconds?: number;
    fields?: FieldIssue[];
  };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export type ContactResponseData = {
  submissionId: string;   // uuid v4
  receivedAt: string;     // ISO 8601 UTC
  duplicate: boolean;
};

export type HealthData = {
  status: 'ok' | 'degraded';
  db: 'up' | 'down';
  email: 'configured' | 'missing';
  version: string;
  checkedAt: string;
};

export type MaintenanceData = {
  purgedMessages: number;
  purgedThrottle: number;
  notificationsRetried: number;
  notificationsFailed: number;
};
```

### 10.1 Uso por lado

| Consumidor | Qué importa | Regla |
|---|---|---|
| `frontend` | `shared/contact-constants.ts` (límites, patrones, códigos y mensajes) + `ApiResponse<ContactResponseData>`, `ApiErrorCode`, `FieldErrorCode` | **No importa `contact-contract.ts`** (arrastraría `zod` al bundle). Valida con `src/lib/contact-validation.ts`, que usa las mismas constantes |
| `backend` | `ContactRequestSchema` (autoridad), `CONTACT_LIMITS`, `ApiFailure` | No escribe mensajes nuevos sin añadirlos al catálogo |
| `qa` | Todo el archivo | Genera casos límite desde `CONTACT_LIMITS` y comprueba el catálogo completo |
| `devops` | `HealthData`, `MaintenanceData` | Configura monitor y cron contra estos esquemas |

---

## 11. Contrato de datos de contenido

El contenido **no** viaja por el API: se consume en build desde `src/content/**` (ver `02-modelo-datos.md` §10). Lo que sí es contrato vinculante es lo que el frontend envía al API y lo que el build garantiza:

| Contrato | Definición | Verificación |
|---|---|---|
| `policyVersion` | `PrivacyPolicy.version` de `src/content/privacy.ts` (`YYYY-MM-DD`) | Prueba unitaria: el formulario envía exactamente ese valor |
| `serviceId` | `Service.id` de `src/content/services.ts` (regex `SERVICE_ID_PATTERN`) | `content:check` valida el patrón; prueba de que el `ctaServiceId` existe |
| `reason` | Derivado del CTA: "Hablemos" → `other`; "Trabajemos juntos"/servicio → `freelance`; empleo → `job` | Prueba de mapeo CTA → `reason` |
| Metadatos por ruta | `RouteMeta` (`02-modelo-datos.md` §10.4) | `verify:build` exige title/description/canonical/OG/JSON-LD |

---

## 12. Contract testing y fuente de verdad

| Nivel | Herramienta | Qué prueba |
|---|---|---|
| Esquema | Vitest + Zod | `ContactRequestSchema` acepta/rechaza exactamente los casos límite (1/2/19/20/80/81/2000/2001, emails inválidos, `consent: false`, `serviceId` mal formado) |
| Respuestas | Vitest + validación contra los esquemas de este documento (Ajv o validación manual equivalente) | Toda respuesta de ejemplo del API cumple `ApiSuccess`/`ApiFailure`; ningún error contiene campos fuera de `error.{code,message,requestId,retryAfterSeconds,fields}` |
| Deriva documental | Test de instantáneas de constantes (`contract.limits.test.ts`) | Si alguien cambia `CONTACT_LIMITS` o un `code`, el test falla y obliga a actualizar este documento en el mismo cambio |
| Integración | Vitest con Postgres de prueba (o dobles) | Duplicado por `idempotency_key`, `429` tras N envíos, `503` con DB caída, mensaje persistido cuando el correo falla, `notified_at NULL` + `email_not_configured` sin configuración de correo |
| Bordes de 1.1 | Vitest (ya en `api/**/*.test.ts`) | `POLICY_VERSION` coincidente y no coincidente (`422` `policyVersion`); presupuesto agotado antes del `COMMIT` (`503`) y después (`200` sin notificar); precedencia de IP con cabeceras malformadas; rate limit de salud (`429` + `Retry-After`) y fail-open; catch-all `/api/*` con y sin `Origin` permitido, incluido `HEAD` |
| Humo en producción | Script de `devops` | `POST` inválido → `422`; `POST` válido de prueba → `200` y fila con `status='new'`; `GET /api/health` → `200`; `GET /api/no-existe` → `404` con `ApiFailure` |
| Navegador | Prueba E2E opcional (H5 en `05-plan-implementacion.md`) | Envío real, estados de error y éxito anunciados |

**Lado autoritativo:** el **servidor** es la autoridad de validación; `shared/contact-contract.ts` es la autoridad de la definición. El frontend no puede ampliar límites; si necesita un mensaje distinto, mapea por `code`.

---

## 13. Compatibilidad y evolución

| Cambio | ¿Rompe? | Procedimiento |
|---|---|---|
| Añadir un valor a `reason` | No | Ampliar enum en `shared` + este documento; el frontend antiguo sigue funcionando |
| Añadir un campo opcional a la petición | No | Documentar y aceptar `additionalProperties: false` sólo con el campo nuevo |
| Añadir un campo a la respuesta | No | Clientes ignoran campos desconocidos |
| Añadir un `code` de error | No | El frontend debe tener un caso por defecto |
| Renombrar/quitar un campo, cambiar límites, volver un campo obligatorio | **Sí** | `/api/v2/*` + despliegue conjunto del frontend; la v1 se retira cuando no haya clientes antiguos (aquí: inmediato, porque frontend y API se despliegan del mismo release) |
| Cambiar el mensaje en español | No | El `code` es el contrato; el mensaje es presentación |
| **Definir `POLICY_VERSION` en el servidor** | No (cambio operativo) | Se activa sólo después de publicar la política nueva, en el mismo release que el frontend. Los envíos con una versión anterior pasan de `200` a `422 policyVersion`: es la intención, no un fallo. Sin la variable, el comportamiento es el de 1.0 (sólo formato) |
| Añadir una ruta o un método | No | Documentar en §2 y §9; el catch-all deja de cubrirla automáticamente |

---

## 14. Cómo se protege el API (resumen operativo)

1. **No vive en Hostinger**: se despliega en Vercel con TLS y variables de entorno en el panel (ADR-003, ADR-010).
2. **La base de datos no acepta conexiones remotas abiertas**: Postgres gestionado con TLS, credenciales sólo en Vercel, sin exposición pública (ADR-004).
3. **CORS cerrado a los orígenes del sitio**; `403` para el resto.
4. **Límite de tasa en BD** (no en memoria: las funciones serverless no comparten estado).
5. **Sin secretos en el frontend**: ninguna variable `VITE_*` es sensible; `verify:build` lo comprueba.
6. **Sin PII en logs**; `X-Request-Id` permite correlacionar un fallo reportado por el visitante sin pedirle datos.
7. **Cron protegido** con `CRON_SECRET` (cabecera enviada por Vercel Cron) y respuesta sin detalles internos.
8. **Monitoreo**: `/api/health` cada 5 min + alerta por correo; el healthcheck sólo expone booleanos y está limitado a 60/min por IP con fail-open.
9. **Rutas desconocidas** bajo `/api/`: `404` con el sobre del contrato y cabeceras CORS/seguridad, sin reflejar la ruta ni registrarla.
10. **Degradación explícita**: sin configuración de correo el mensaje se guarda (nunca se pierde) y el health lo declara; el visitante no ve un error que no puede resolver.
