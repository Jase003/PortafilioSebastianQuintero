# API de contacto (`api/`)

API mínima del portafolio: **sólo** formulario, healthcheck y mantenimiento. Sin framework, sin cookies ni sesiones.
Contrato vinculante: `docs/architecture/03-contratos-api.md` (esquema ejecutable en `shared/contact-contract.ts`).

| Método | Ruta | Función |
|---|---|---|
| `POST`, `OPTIONS` | `/api/contact` | Validar, antispam, idempotencia, persistir, notificar |
| `GET`, `HEAD`, `OPTIONS` | `/api/health` | Estado (BD `SELECT 1`, correo configurado) |
| `GET` | `/api/cron/maintenance` | Purga por retención + reintento de notificaciones (`Bearer CRON_SECRET`) |

## Estructura

```text
api/
├─ contact.ts              # POST/OPTIONS /api/contact
├─ health.ts               # GET/HEAD/OPTIONS /api/health
├─ cron/maintenance.ts     # GET /api/cron/maintenance
└─ _lib/                   # no genera ruta (prefijo "_")
   ├─ config.ts            # único lector de process.env (valida y no imprime secretos)
   ├─ http.ts              # CORS, envolturas, cabeceras, cuerpo de 16 KB, neg. de contenido
   ├─ router.ts            # método → handler, 405 con Allow
   ├─ db.ts                # cliente Neon HTTP, timeouts, error saneado
   ├─ throttle.ts          # ventana deslizante por bucket (UPSERT atómico)
   ├─ contact-service.ts   # insert + idempotencia + notificación + purga/reintento
   ├─ email.ts             # Resend por HTTP API, mapeo de errores
   ├─ log.ts               # log estructurado con lista blanca (sin PII)
   └─ testing.ts           # SÓLO pruebas: dobles en memoria
```

Handlers web-standard `(request: Request) => Promise<Response>`; cada ruta exporta además un
`create*Handler(overrides)` con dependencias inyectables para tests.

## Variables de entorno

Se leen exclusivamente en `api/_lib/config.ts`. Nunca se imprimen ni se devuelven.

| Variable | Secreta | Obligatoria | Uso |
|---|---|---|---|
| `DATABASE_URL` | Sí | Sí | Postgres (Neon) con TLS |
| `IP_HASH_PEPPER` | Sí | Sí | HMAC del bucket `ip:` |
| `ALLOWED_ORIGINS` | No | Sí | Lista separada por comas (CORS por lista blanca) |
| `CRON_SECRET` | Sí | Sí (cron) | Autoriza `/api/cron/maintenance` |
| `RESEND_API_KEY` | Sí | Sí (producción) | Envío de notificación |
| `CONTACT_FROM_EMAIL` | No | Sí (producción) | Remitente verificado |
| `CONTACT_FROM_NAME` | No | No | Nombre visible del remitente |
| `CONTACT_TO_EMAIL` | Sí (dato personal) | Sí (producción) | Destino de la notificación |
| `EMAIL_DRIVER` | No | No | `resend` \| `log` (por defecto `log`, no envía) |
| `APP_VERSION` | No | No | Se publica en `/api/health` (`0.0.0` si falta) |

Si falta una variable obligatoria, `/api/contact` y `/api/health` responden `503` (nunca filtran el nombre de la
variable en el cuerpo; sólo se registra `request.bootstrap_failed` en logs).

## Cómo probar

```powershell
npx vitest run api shared          # 171 pruebas, sin red ni base de datos
npx tsc --noEmit -p tsconfig.node.json
npx eslint api shared scripts/migrate.ts
```

Los dobles viven en `api/_lib/testing.ts`: `createMemoryDb()` interpreta exactamente las consultas del servicio,
`createFakeEmailSender()` y `createTestLogger()` permiten verificar persistencia, cuotas y ausencia de PII.

## Base de datos

```powershell
$env:DATABASE_URL = 'postgresql://...'   # nunca en el repositorio
npx tsx scripts/migrate.ts               # aplica migraciones pendientes (idempotente)
npx tsx scripts/migrate.ts --status      # lista aplicadas y pendientes
```

- `db/migrations/NNNN_descripcion.sql` se aplica en orden, cada archivo en una transacción y registrado en
  `schema_migrations`; si falla no queda rastro.
- `db/maintenance/purge.sql` documenta la purga manual (respaldo del cron).

## Requisitos operativos (para `devops`)

1. `vercel.json`: `functions.maxDuration = 10` y cron diario a las 04:00 UTC → `GET /api/cron/maintenance`.
2. Rol de base de datos con mínimo privilegio: `SELECT/INSERT/UPDATE/DELETE` sobre `contact_messages` y
   `contact_throttle`, más DDL sólo durante migraciones.
3. `ALTER ROLE ... SET statement_timeout = '5s'` como segunda red de seguridad (además del timeout del cliente).
4. Monitor externo cada 3–5 min contra `/api/health` (alerta si `503` o `status: degraded`).
5. Configurar `APP_VERSION` con la versión del release y `EMAIL_DRIVER=resend` en producción.

## Supuestos y divergencias declaradas

- **Mensajes del catálogo**: `shared/contact-contract.ts` exporta además `ERROR_MESSAGES`,
  `FIELD_ERROR_MESSAGES` y los esquemas de respuesta (`ContactSuccess`, `ApiFailure`, `HealthData`,
  `Maintenance`). El doc §10 no los lista, pero §5 los define; `arquitecto` puede incorporarlos al espejo.
- **Intervalo mínimo de 60 s**: se implementa como un tercer bucket `ip:gap:<hmac32>` (ventana 60 s, límite 1)
  en la misma tabla `contact_throttle`, para no añadir columnas al DDL normativo.
- **Idempotencia**: se consulta `idempotency_key` antes de consumir cuota, de modo que un reintento devuelve
  `200 duplicate: true` en lugar de `429`; el `INSERT ... ON CONFLICT` sigue protegiendo la carrera real.
- **Descarte silencioso**: honeypot y `formElapsedMs` se evalúan **antes** de validar, para no revelar reglas al bot.
- **Rama sin JS**: `303 Location` se construye con el `Origin` de la petición y, si no viene, con el primer origen
  de `ALLOWED_ORIGINS`. Los errores HTML enlazan al sitio sólo cuando se conoce esa base.
- **Longitudes UTF-16 vs caracteres**: la BD cuenta caracteres y el esquema compartido unidades UTF-16; el
  servidor revalida los mínimos por puntos de código para no responder `503` ante un `CHECK`.
- **`/api/health`**: `degraded` + `200` si la BD responde pero el correo no está configurado (`EMAIL_DRIVER=log`
  cuenta como no configurado); `503` con `Retry-After` si la BD no responde.
- **Logs**: no incluyen nombre, email, mensaje, IP ni user-agent; sólo la lista blanca de `api/_lib/log.ts`.
