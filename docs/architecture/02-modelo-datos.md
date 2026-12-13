# 02 · Modelo de datos

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.1 · **Fecha:** 2026-12-13
**Autor:** `arquitecto` · **Estado:** propuesto
**Vinculante para:** `backend` (implementación), `qa` (pruebas), `devops` (respaldos y purga), `revisor` (cumplimiento).
**Referencias:** REQ-07, REQ-12, NFR-05, NFR-07, NFR-10, US-07, US-12, D-07, P-05, RG-03, RG-09.

> **Revisión 1.1 (2026-12-13).** Dos correcciones de coherencia con el código, sin cambios de esquema ni de retención: (1) `Prose` es texto plano, no Markdown (`markdown-it` retirado; §10.2); (2) se enumera el origen de `notification_error_code`, incluido `email_not_configured` cuando el correo no está configurado (§6).

---

## 1. Principios

1. **Dos dominios separados:** datos de contacto (PostgreSQL, servidor) y contenido editorial (TypeScript tipado, repositorio). No se mezclan: el contenido no vive en la base de datos y la base de datos no guarda contenido.
2. **Minimización primero (NFR-05):** si un dato no sostiene una finalidad declarada en la política de privacidad, no se guarda.
3. **Integridad en la base de datos, no sólo en el código:** `CHECK`, `UNIQUE`, `NOT NULL` y tipos estrictos. El API valida; la base de datos no confía en el API.
4. **Esquema pequeño y explícito:** 3 tablas. Nada de auditoría genérica, ni EAV, ni soft-delete universal.
5. **Retención ejecutable:** la política de retención (P-05) se implementa con una consulta programada, no con una promesa en un documento.

---

## 2. Alcance del modelo

| Dominio | Entidades | Almacenamiento | Mutable por |
|---|---|---|---|
| Contacto | `contact_messages`, `contact_throttle`, `schema_migrations` | PostgreSQL gestionado (Neon), acceso sólo desde el API | Autor (SQL/consola) y proceso de purga |
| Contenido | `Profile`, `Project`, `Service`, `RouteMeta`, `PrivacyPolicy` | Archivos `src/content/**` tipados (ADR-008) | Autor (commit + release) |

No existen tablas de usuarios, sesiones, roles, pedidos, suscripciones, comentarios, notas de blog ni analítica: todos están fuera del alcance del MVP (REQ-17…REQ-19, D-04, D-05).

---

## 3. Diagrama entidad-relación (contacto)

```mermaid
erDiagram
  CONTACT_MESSAGES {
    uuid id PK
    timestamptz created_at
    varchar name
    varchar email
    varchar reason
    varchar service_id
    text message
    timestamptz consent_at
    varchar consent_version
    varchar status
    varchar idempotency_key UK
    timestamptz notified_at
    smallint notification_attempts
    varchar notification_error_code
    timestamptz deleted_at
  }
  CONTACT_THROTTLE {
    varchar bucket_key PK
    timestamptz window_start
    smallint hits
    timestamptz expires_at
  }
  SCHEMA_MIGRATIONS {
    varchar version PK
    timestamptz applied_at
  }
```

`contact_throttle` y `contact_messages` **no** tienen relación por clave: el throttle usa un bucket hasheado (IP/email) con vida de 24 h y no debe poder cruzarse con los mensajes para reconstruir identidades (minimización).

---

## 4. Tabla `contact_messages` (mensajes del formulario)

### 4.1 Diccionario de datos

| Campo | Tipo PostgreSQL | Nulo | Default | Restricción / validación | Finalidad |
|---|---|---|---|---|---|
| `id` | `uuid` | No | — (generado por el API, UUID v4) | PK | Identificador opaco devuelto al cliente (`submissionId`) |
| `created_at` | `timestamptz` | No | `now()` | UTC; base de la retención | Fecha y hora de recepción (US-07) |
| `name` | `varchar(80)` | No | — | `char_length between 2 and 80`; sin `<`/`>` | Responder al remitente |
| `email` | `varchar(254)` | No | — | `char_length between 6 and 254`; formato validado en API | Responder al remitente (único canal de retorno) |
| `reason` | `varchar(16)` | No | — | `CHECK reason IN ('job','freelance','other')` | Priorizar y enrutar el mensaje (US-01, US-06) |
| `service_id` | `varchar(64)` | Sí | `NULL` | `CHECK service_id IS NULL OR service_id ~ '^[a-z0-9][a-z0-9-]{0,63}$'` | Saber qué servicio interesa (US-06); sin `FK` porque el catálogo vive en contenido |
| `message` | `text` | No | — | `char_length between 20 and 2000` | Contenido del mensaje |
| `consent_at` | `timestamptz` | No | — | Igual a `created_at` en la práctica | Evidencia del consentimiento (Ley 1581, NFR-10) |
| `consent_version` | `varchar(16)` | No | — | `^[0-9]{4}-[0-9]{2}-[0-9]{2}$` (fecha de la política aceptada) | Saber **qué** versión de la política aceptó (US-12) |
| `status` | `varchar(12)` | No | `'new'` | `CHECK status IN ('new','read','replied','archived')` | Gestión manual del autor |
| `idempotency_key` | `varchar(64)` | Sí | `NULL` | `^[A-Za-z0-9_-]{8,64}$`; índice único parcial | Evitar duplicados por reintento/doble clic |
| `notified_at` | `timestamptz` | Sí | `NULL` | — | Marca de notificación enviada; `NULL` = pendiente |
| `notification_attempts` | `smallint` | No | `0` | `>= 0 and <= 5` | Control de reintentos (cron) |
| `notification_error_code` | `varchar(40)` | Sí | `NULL` | Código interno, sin PII | Diagnóstico de fallos de correo |
| `deleted_at` | `timestamptz` | Sí | `NULL` | — | Supresión a solicitud (derecho de supresión) |

**Campos deliberadamente ausentes** (y por qué):

| Dato | Decisión | Motivo |
|---|---|---|
| IP en claro | **No se guarda** | NFR-05. Sólo se usa hasheada y con vida de 24 h en `contact_throttle` |
| `user_agent` | **No se guarda** | No sostiene ninguna finalidad declarada; aumenta la huella sin aportar valor antifraude real |
| `referer`, `path`, `utm_*` | **No se guarda** | Analítica está fuera del MVP (D-04); sería dato personal sin finalidad |
| Teléfono / documento | **No se pide** | US-12 exige minimización explícita |
| Adjuntos | **No se admiten** | Superficie de ataque y almacenamiento; fuera de alcance |
| `ip_hash` en el mensaje | **No** | Se separa en `contact_throttle` para que no exista vínculo persistente mensaje ↔ IP |

### 4.2 DDL normativo (PostgreSQL 16+, Neon)

```sql
-- db/migrations/0001_init.sql
create table if not exists schema_migrations (
  version     varchar(40) primary key,
  applied_at  timestamptz not null default now()
);

create table if not exists contact_messages (
  id                        uuid primary key,
  created_at                timestamptz not null default now(),
  name                      varchar(80)  not null,
  email                     varchar(254) not null,
  reason                    varchar(16)  not null,
  service_id                varchar(64),
  message                   text         not null,
  consent_at                timestamptz  not null,
  consent_version           varchar(16)  not null,
  status                    varchar(12)  not null default 'new',
  idempotency_key           varchar(64),
  notified_at               timestamptz,
  notification_attempts     smallint     not null default 0,
  notification_error_code   varchar(40),
  deleted_at                timestamptz,

  constraint contact_messages_reason_chk
    check (reason in ('job', 'freelance', 'other')),
  constraint contact_messages_status_chk
    check (status in ('new', 'read', 'replied', 'archived')),
  constraint contact_messages_name_len_chk
    check (char_length(name) between 2 and 80),
  constraint contact_messages_name_chars_chk
    check (position('<' in name) = 0 and position('>' in name) = 0),
  constraint contact_messages_email_len_chk
    check (char_length(email) between 6 and 254),
  constraint contact_messages_message_len_chk
    check (char_length(message) between 20 and 2000),
  constraint contact_messages_service_chk
    check (service_id is null or service_id ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  constraint contact_messages_consent_version_chk
    check (consent_version ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  constraint contact_messages_idempotency_chk
    check (idempotency_key is null or idempotency_key ~ '^[A-Za-z0-9_-]{8,64}$'),
  constraint contact_messages_attempts_chk
    check (notification_attempts between 0 and 5)
);

create unique index if not exists contact_messages_idempotency_key_uq
  on contact_messages (idempotency_key)
  where idempotency_key is not null;

create index if not exists contact_messages_created_at_idx
  on contact_messages (created_at desc);

create index if not exists contact_messages_notification_pending_idx
  on contact_messages (created_at)
  where notified_at is null and deleted_at is null;

create table if not exists contact_throttle (
  bucket_key    varchar(72) primary key,
  window_start  timestamptz not null,
  hits          smallint    not null,
  expires_at    timestamptz not null,

  constraint contact_throttle_hits_chk check (hits between 0 and 1000)
);

create index if not exists contact_throttle_expires_at_idx
  on contact_throttle (expires_at);
```

### 4.3 Mapeo a MySQL 8 (sólo si se activa el plan B de ADR-003)

La lógica y el contrato no cambian; cambian tipos y sintaxis. Este mapeo es **informativo** y sólo aplica si el backend se reimplementa en PHP/MySQL en Hostinger.

| Campo | Tipo MySQL 8 |
|---|---|
| `id` | `CHAR(36)` PK |
| `created_at`, `consent_at`, `notified_at`, `deleted_at` | `DATETIME(3)` (`UTC_TIMESTAMP(3)`) |
| `name` | `VARCHAR(80)` |
| `email` | `VARCHAR(254)` |
| `reason` | `VARCHAR(16)` + `CHECK` (MySQL 8.0.16+ lo aplica) |
| `service_id` | `VARCHAR(64)` |
| `message` | `TEXT` + `CHECK (CHAR_LENGTH(message) BETWEEN 20 AND 2000)` |
| `consent_version` | `VARCHAR(16)` |
| `status` | `VARCHAR(12)` |
| `idempotency_key` | `VARCHAR(64)` + índice único |
| `notification_attempts` | `TINYINT UNSIGNED` |
| `notification_error_code` | `VARCHAR(40)` |
| `bucket_key` | `VARCHAR(72)` PK |
| `window_start`, `expires_at` | `DATETIME(3)` |
| `hits` | `SMALLINT UNSIGNED` |

Diferencias a documentar si se activa: `utf8mb4_unicode_ci`, `DATETIME` sin zona (guardar siempre UTC), ausencia de índices parciales (se sustituyen por índices compuestos o por filtro en consulta).

---

## 5. Índices y su justificación (consulta real)

| Índice | Consulta que lo justifica | Frecuencia |
|---|---|---|
| `contact_messages_idempotency_key_uq` (único parcial) | `insert ... on conflict (idempotency_key) do nothing` para detectar duplicado exacto | Por envío con clave |
| `contact_messages_created_at_idx (desc)` | Listado de mensajes recientes del autor y purga por antigüedad | Manual + diaria |
| `contact_messages_notification_pending_idx` (parcial) | `select ... where notified_at is null and deleted_at is null` en el cron de reintento | Diaria |
| `contact_throttle.expires_at_idx` | `delete from contact_throttle where expires_at < now()` | Diaria |
| PK `contact_throttle.bucket_key` | Upsert de ventana deslizante | Cada petición |

**Índices descartados a propósito:** `email` (no hay búsqueda por email; el control de abuso usa hash en el throttle), `status` (cardinalidad 4 y tabla diminuta), `reason` (sin consulta agregada en el MVP).

---

## 6. Flujo de escritura del formulario

```mermaid
sequenceDiagram
  participant B as Navegador
  participant F as API /api/contact
  participant T as contact_throttle
  participant M as contact_messages
  participant R as Resend
  B->>F: POST (JSON + Idempotency-Key)
  F->>F: validación Zod + honeypot + origen
  F->>T: upsert bucket ip:<hmac> y email:<hmac>
  alt límite excedido
    F-->>B: 429 + Retry-After
  else permitido
    F->>M: insert (idempotency_key, consent_at, ...)
    alt clave duplicada
      F->>M: select por idempotency_key
      F-->>B: 200 (duplicate: true)
    else insertado
      F->>R: notificación (timeout 5 s)
      R-->>F: ok | error
      F->>M: update notified_at / error_code
      F-->>B: 200 (submissionId, receivedAt)
    end
  end
```

**Reglas de integridad del flujo**

1. El usuario **sólo** recibe confirmación después del `COMMIT` (evita pérdida silenciosa, US-07).
2. Si el correo falla, el mensaje queda persistido con `notified_at = NULL` y `notification_error_code` con el código interno (`email_not_configured` si falta configuración, `email_timeout`, `email_auth`, etc.) y se reintenta por cron (máximo 5 intentos). El fallo de correo **no** es un error visible para el visitante.
3. El throttle y el mensaje comparten petición pero **no** transacción: un fallo al escribir el mensaje no debe consumir cuota del throttle de forma engañosa (se ejecuta primero el throttle, con *fail-open* controlado: si el throttle falla, se permite el envío y se registra `throttle_error`).
4. `consent_at` se fija con el reloj del servidor, nunca con datos del cliente.

---

## 7. Ventana deslizante de rate limit (`contact_throttle`)

Un solo `UPSERT` atómico por bucket, sin tablas auxiliares ni Redis:

```sql
insert into contact_throttle (bucket_key, window_start, hits, expires_at)
values (:bucket, now(), 1, now() + interval '1 hour')
on conflict (bucket_key) do update
  set hits = case
        when contact_throttle.window_start < now() - :window  then 1
        else contact_throttle.hits + 1
      end,
      window_start = case
        when contact_throttle.window_start < now() - :window  then now()
        else contact_throttle.window_start
      end,
      expires_at = greatest(contact_throttle.expires_at, now() + interval '1 hour')
returning hits;
```

| Bucket | `window` | Límite | Respuesta al exceder |
|---|---|---|---|
| `ip:<hmac-sha256(ip + pepper)[0:32]>` | 10 min | 5 envíos | 429 `rate_limited`, `retryAfterSeconds` |
| `email:<sha256(email normalizado)[0:32]>` | 60 min | 3 envíos | 429 `rate_limited` |
| Intervalo mínimo entre envíos por IP | 60 s | 1 | 429 con `retryAfterSeconds` restante |

El intervalo de 60 s hace literal el criterio de US-07 ("un humano que envía varias veces en un minuto recibe un mensaje de espera"). Coste aceptado: un usuario legítimo que quiera reenviar tras corregir un error espera hasta un minuto; el formulario deshabilita el botón tras un envío correcto para que el caso normal no lo encuentre.

El uso de HMAC con `IP_HASH_PEPPER` impide diccionar IPs desde la tabla. `expires_at` a 1 h garantiza la purga aunque el proceso diario falle un día.

---

## 8. Migraciones, versionado y datos semilla

| Aspecto | Decisión |
|---|---|
| Formato | SQL plano numerado en `db/migrations/NNNN_descripcion.sql` (0001, 0002, …) |
| Ejecutor | `npm run db:migrate` → `scripts/migrate.ts` usa `@neondatabase/serverless`, ejecuta en orden, registra en `schema_migrations` y aborta ante error |
| Transaccionalidad | Cada migración se aplica en una transacción; los cambios destructivos requieren migración separada y respaldo previo (manual, documentado) |
| Compatibilidad | **Sólo aditivas** en el MVP (añadir columna nula o con default, añadir índice). Un `DROP` o cambio de tipo exige ventana de mantenimiento y actualización de este documento |
| Rollback | No hay *down migrations* automáticas (YAGNI en 3 tablas): el rollback es restaurar el respaldo o aplicar una migración compensatoria revisada |
| Entornos | `dev` (rama Neon) y `main` (producción). Nunca se ejecuta `db:migrate` contra `main` desde un equipo sin autorización del `lead` |
| Semillas | **Ninguna** en la base de datos. El contenido semilla son los archivos de `src/content/**` versionados en Git |
| Verificación | `npm run db:status` lista aplicadas/pendientes; CI comprueba que las migraciones aplican sobre una base vacía (job opcional) |

---

## 9. Retención, borrado y anonimización

Alineado a **P-05** y a la Ley 1581 de 2012 / Decreto 1377 de 2013 (NFR-10).

| Dato | Plazo | Acción al vencer | Mecanismo |
|---|---|---|---|
| Mensajes de contacto (`contact_messages` con `deleted_at IS NULL`) | **12 meses** desde `created_at` | Borrado físico | Cron diario `GET /api/cron/maintenance` |
| Mensajes suprimidos (`deleted_at IS NOT NULL`) | **≤ 30 días** desde la supresión | Borrado físico | Mismo cron |
| Buckets de throttle (`contact_throttle`) | **24 h** desde `expires_at` (máximo 1 h tras uso) | Borrado físico | Mismo cron |
| Logs del proveedor (Vercel) | Retención del plan gratuito (días) | Expiración del proveedor | No contienen datos personales |
| Copias de seguridad | Sin PITR de largo plazo en capa gratuita | — | `pg_dump` mensual opcional a almacenamiento del autor, cifrado, borrado a 90 días |

### 9.1 Justificación de los 12 meses (P-05)

- **Suficiente:** una conversación profesional (empleo o freelance) puede reabrirse meses después; perder el hilo antes de 12 meses obliga a pedir de nuevo los datos al visitante.
- **Proporcional:** es el plazo habitual para correspondencia comercial y permite atender una reclamación dentro del año siguiente (marco de prescripción ordinario en Colombia).
- **Verificable:** un único `WHERE created_at < now() - interval '12 months'` es auditable por `qa` y `revisor` sin ambigüedad.
- **Alternativas descartadas:** 6 meses (riesgo de perder hilos abiertos), 24 meses (excede lo necesario y agrava el riesgo RG-09), indefinido (incumple minimización y retención).

### 9.2 Derechos del titular (acceso, corrección, supresión)

Procedimiento manual, sin panel (REQ-18 fuera de alcance):

1. El titular escribe al email público indicado en `/privacidad`.
2. El autor localiza el mensaje por email + fecha y responde con el contenido almacenado (acceso) o lo corrige.
3. Para supresión: `update contact_messages set deleted_at = now(), status = 'archived' where id = :id;` → el cron lo elimina físicamente en ≤ 30 días.
4. Purga inmediata (opcional): `delete from contact_messages where id = :id;`
5. Registro de la solicitud: en el buzón del autor (fuera de la base de datos, para no crear un registro de datos personales adicional).

Los scripts están en `db/maintenance/purge.sql` y se documentan en `docs/devops/04-release.md`.

### 9.3 Anonimización

No se anonimiza: se **elimina**. Un mensaje sin nombre/email/mensaje no tiene valor de negocio, así que mantener una fila anonimizada sólo añade riesgo. Excepción: si `producto` necesitara métricas históricas, se permitiría conservar **sólo** `created_at`, `reason` y `status` (sin contenido) — no se implementa ahora.

### 9.4 Indicadores operativos (SQL manual)

```sql
-- Volumen y antigüedad
select date_trunc('day', created_at) as dia, count(*) from contact_messages group by 1 order by 1 desc limit 30;
-- Notificaciones pendientes (revisar a diario si hay alertas)
select id, created_at, notification_attempts, notification_error_code
from contact_messages where notified_at is null and deleted_at is null order by created_at;
-- Candidatos a purga (debe ser 0 tras el cron)
select count(*) from contact_messages where created_at < now() - interval '12 months';
```

---

## 10. Modelo de contenido (archivos tipados)

**Decisión (ADR-008):** el contenido vive en `src/content/**` como módulos TypeScript validados con Zod en build. No hay CMS, ni base de datos editorial, ni Markdown con frontmatter. Razón: tipado real, errores en build, y edición de un proyecto en < 30 min (NFR-07) sin tocar componentes.

### 10.1 `Profile` — `src/content/profile.ts`

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `fullName` | `string` | Sí | 2–80 caracteres |
| `headline` | `string` | Sí | ≤ 120; rol profesional en una línea |
| `roles` | `string[]` | Sí | 1–3 elementos (p. ej. "Desarrollador web") |
| `valueProposition` | `string` | Sí | ≤ 160 |
| `location` | `{ city: string; countryCode: 'CO' }` | Sí | — |
| `publicEmail` | `string` (email) | Sí | Email real y verificado (DEP-06) |
| `links` | `{ github: Url; linkedin: Url; whatsapp?: Url; instagram?: Url }` | `github`, `linkedin` sí; resto opcional | `https` absoluto, dominio permitido; nunca `"#"` (US-02) |
| `cv` | `{ url: string; fileName: string }` | Sí | `url` estable (`/cv/<archivo>.pdf`) |
| `photo` | `{ sources: ImageSources; alt: string }` | Sí | `alt` descriptivo no vacío |
| `education` | `{ institution: string; program: string; stage: string; status: 'in-progress' \| 'graduated' }` | Sí | `stage` p. ej. "7.º semestre" |
| `skills` | `{ area: string; items: string[] }[]` | Sí | 2–6 áreas, 1–12 ítems por área |
| `availability` | `{ open: boolean; note: string }` | Sí | Texto honesto, sin promesas |
| `seo` | `{ jobTitle: string; sameAs: Url[] }` | Sí | Alimenta JSON-LD `Person` (REQ-10) |

### 10.2 `Project` — `src/content/projects/<slug>.ts`

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `slug` | `string` | Sí | `^[a-z0-9]+(-[a-z0-9]+)*$`, único, ≤ 60 |
| `title` | `string` | Sí | ≤ 70 |
| `summary` | `string` | Sí | ≤ 160 (tarjeta, US-03) |
| `year` | `number` | Sí | 2020…año actual |
| `type` | `'academic' \| 'personal' \| 'freelance'` | Sí | Alimenta el filtro por tipo (US-03) |
| `status` | `'published' \| 'draft'` | Sí | `draft` no se prerenderiza ni entra al sitemap |
| `featured` | `boolean` | Sí | Orden: destacados primero, luego `year` desc (US-03) |
| `technologies` | `string[]` | Sí | 1–12; alimenta el filtro por tecnología |
| `links` | `{ repository?: Url; demo?: Url }` | No | Sólo se renderiza lo declarado (US-03) |
| `cover` | `{ sources: ImageSources; alt: string }` | Sí | `alt` descriptivo |
| `caseStudy` | `{ problem: Prose; role: Prose; decisions: { title: string; body: Prose }[]; result: Prose; learnings: Prose }` | Sí | `decisions`: 1–6 bloques; cada `Prose` 1–4 párrafos (US-04) |
| `evidence` | `{ label: string; url: Url }[]` | No | Verificabilidad de afirmaciones (US-04) |
| `updatedAt` | `string` (ISO `YYYY-MM-DD`) | Sí | Alimenta `lastmod` del sitemap |

`Prose` = `string` en **texto plano**: React lo escapa y se renderiza con saltos de línea preservados (`whitespace-pre-line`). No hay HTML, ni Markdown interpretado, ni `dangerouslySetInnerHTML`.

> **Revisión 1.1 (2026-12-13).** La versión 1.0 definía `Prose` como Markdown con `markdown-it` (`html: false`). `markdown-it` se retiró por no tener ningún uso en la implementación (ver ADR-008, enmienda): hoy un `**texto**` escrito por el autor se ve literal. El tipo no cambia (`string`); sí cambia la interpretación. Si se recupera Markdown, se hace con una decisión nueva y dependencia acotada a la ruta de prosa.

`src/content/projects/index.ts` es el **único** registro: importa cada proyecto, valida con Zod, ordena y exporta `projects: Project[]` y `publishedProjects: Project[]`. Añadir un proyecto = crear el archivo + una línea en el índice.

### 10.3 `Service` — `src/content/services.ts`

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `id` | `string` | Sí | `^[a-z0-9][a-z0-9-]{0,63}$`, único; **mismo formato que `service_id` del API** |
| `title` | `string` | Sí | ≤ 60 |
| `audience` | `string` | Sí | ≤ 120 |
| `includes` | `string[]` | Sí | 2–8 viñetas |
| `excludes` | `string[]` | Sí | 1–6 viñetas ("qué no incluye") |
| `process` | `{ title: string; description: string }[]` | Sí | 3–5 pasos |
| `deliveryEstimate` | `string` | Sí | P. ej. "2–3 semanas" |
| `pricing` | `{ mode: 'quote' \| 'range'; note: string }` | Sí | Sin precios ficticios (US-06) |
| `ctaServiceId` | `string` | Sí | Igual a `id`; construye `/contacto/?motivo=freelance&servicio=<id>` |

Cantidad: 3–4 servicios (REQ-06). El API **no** valida la existencia del `serviceId` (no depende del contenido, ADR-007); el frontend sólo envía ids del catálogo.

### 10.4 `RouteMeta` — metadatos por ruta

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `id` | `string` | Sí | Clave estable (`home`, `projects`, `project-detail`, …) |
| `path` | `string` | Sí | Canónico, **con barra final** salvo `/` |
| `title` | `string` | Sí | ≤ 60, único entre rutas (US-10) |
| `description` | `string` | Sí | ≤ 160, única entre rutas (US-10) |
| `ogImage` | `string` | Sí | Ruta absoluta a 1200×630 |
| `ogType` | `'website' \| 'article' \| 'profile'` | Sí | `article` en casos de estudio |
| `noindex` | `boolean` | No | `true` en `/contacto/gracias/` y `/404.html` |
| `lastModified` | `string` (ISO date) | Sí | `lastmod` del sitemap |

Los metadatos de caso de estudio se derivan de `Project` (`title`, `summary`, `cover`) y se validan con las mismas longitudes.

### 10.5 `PrivacyPolicy` — `src/content/privacy.ts`

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `version` | `string` | Sí | `YYYY-MM-DD`; se envía como `policyVersion` en el formulario |
| `updatedAt` | `string` | Sí | Se muestra en `/privacidad` (US-12) |
| `controller` | `{ name: string; email: string; city: string }` | Sí | Responsable del tratamiento |
| `sections` | `{ id: string; title: string; body: Prose }[]` | Sí | Debe incluir finalidad, datos, plazo (12 meses), base legal, derechos y fecha |

`version` es la **única** fuente del `policyVersion` que viaja al API; cambiarla invalida la evidencia de las aceptaciones anteriores (correcto: cada mensaje conserva la versión que aceptó).

### 10.6 Ejemplo de archivo de proyecto (referencia para el autor)

```ts
// src/content/projects/gestor-inventario.ts
import type { Project } from './types';

export const gestorInventario: Project = {
  slug: 'gestor-inventario',
  title: 'Gestor de inventario para tienda de barrio',
  summary: 'Aplicación web para registrar entradas y salidas de stock sin hojas de cálculo.',
  year: 2025,
  type: 'academic',
  status: 'published',
  featured: true,
  technologies: ['React', 'TypeScript', 'Node.js', 'MySQL'],
  links: { repository: 'https://github.com/[USUARIO]/[REPO]' },
  cover: { sources: coverSources, alt: 'Pantalla principal del gestor con tabla de productos' },
  caseStudy: {
    problem: 'El inventario se llevaba en cuadernos y hojas de cálculo duplicadas…',
    role: 'Autor único: modelo de datos, API y interfaz…',
    decisions: [
      { title: 'Por qué no usé un framework de backend', body: 'El alcance era una API de 6 rutas…' },
    ],
    result: 'Registro de movimientos en menos de 15 segundos por operación…',
    learnings: 'Aprendí a modelar stock con movimientos en lugar de un campo mutable…',
  },
  evidence: [{ label: 'Repositorio público', url: 'https://github.com/[USUARIO]/[REPO]' }],
  updatedAt: '2026-01-15',
};
```

### 10.7 Preparación de fase 2 (blog) sin sobre-ingeniería

No se implementa nada. Se reserva el contrato para que añadirlo no obligue a rediseñar:

| Previsto en fase 2 | Contrato reservado |
|---|---|
| Rutas `/notas/` y `/notas/<slug>/` | Añadir entradas al manifiesto `src/routes.tsx` |
| `Post` tipado | `{ slug, title, summary, publishedAt, updatedAt, draft, tags, body: Prose }` en `src/content/posts/` |
| RSS `/notas/rss.xml` | `scripts/generate-sitemap.ts` se extiende para emitir feed |
| `noindex` de borradores | Mismo campo `draft` excluido del build, como `Project.status = 'draft'` |

Requisito de diseño que se mantiene: **ninguna** de estas piezas entra en el bundle del MVP ni en la CSP del MVP.

---

## 11. Reglas para `backend`, `qa` y `revisor`

1. `backend` no altera tipos ni columnas sin actualizar este documento y la migración correspondiente.
2. `qa` verifica: longitud de campos límite (1/2/19/20/2000/2001 caracteres), `CHECK` activos, duplicado por `idempotency_key`, purga a 12 meses y a 24 h, y ausencia de IP/UA en `contact_messages`.
3. `revisor` verifica que ningún log, error o respuesta expone `name`, `email` o `message` de otro remitente.
4. Cualquier cambio que aumente datos personales exige pasar por `producto` (RG-09, NFR-05) antes de tocar este modelo.
