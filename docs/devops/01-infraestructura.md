# 01 · Infraestructura

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.0 · **Fecha:** 2026-12-13
**Autor:** `devops` · **Estado:** listo para revisión de `revisor` y `lead`
**Base vinculante:** `docs/architecture/01-stack.md` (§4–§9), `03-contratos-api.md` (§3, §6), `04-adrs.md` (ADR-003/004/005/010/011/012), `05-plan-implementacion.md` (H0, H5, H8, H9).

> Este documento describe la infraestructura **real** que hay que contratar y operar: dos planos de despliegue independientes (estáticos en Hostinger, API en Vercel) sobre una base de datos gestionada (Neon) y un proveedor de correo (Resend). No hay contenedores, ni Kubernetes, ni Terraform: con 9 páginas estáticas y 3 endpoints, cualquier orquestador añadiría coste y superficie sin beneficio (YAGNI).

---

## 1. Resumen

| Pieza | Proveedor | Plan | Qué aloja | Coste |
|---|---|---|---|---|
| Frontend estático | Hostinger Single Web Hosting | contratado por el autor | `dist/` completo en `public_html/` | ya asumido |
| API | Vercel Functions | Hobby (gratis) | `api/*.ts` (contacto, health, cron) | 0 € |
| Datos | Neon PostgreSQL | Free | `contact_messages`, `contact_throttle`, `schema_migrations` | 0 € |
| Correo | Resend | Free | notificación al buzón del autor | 0 € |
| DNS / TLS | DNS del dominio + Let's Encrypt (Hostinger) + TLS de Vercel | — | `[DOMINIO]` y `api.[DOMINIO]` | 0 € |
| Monitor | Better Stack o UptimeRobot | Free | disponibilidad de `/` y `/api/health` | 0 € |
| CI | GitHub Actions | Free (repo público o minutos incluidos) | verificación del artefacto | 0 € |

**Dominios**

| Host | Destino | Uso |
|---|---|---|
| `https://[DOMINIO]` | Hostinger `public_html` | sitio público |
| `https://www.[DOMINIO]` | 301 → `https://[DOMINIO]` | canónico sin `www` |
| `https://api.[DOMINIO]` | Vercel (CNAME) | API del formulario y healthcheck |

Se usa un **subdominio propio** para el API, no `*.vercel.app`: permite `connect-src`/`form-action` cerrados a un origen concreto y evita acoplar la CSP a un dominio de terceros.

---

## 2. Topología

```mermaid
flowchart LR
  U[Visitante] -->|HTTPS 443| H[Hostinger: public_html<br/>HTML SSG + assets + .htaccess]
  U -->|POST /api/contact<br/>GET /api/health| V[Vercel Functions<br/>Node 22 · maxDuration 10 s]
  V -->|SQL sobre TLS| N[(Neon PostgreSQL<br/>rama main)]
  V -->|HTTP API| R[Resend]
  R -->|notificación| M[Buzón del autor]
  C[Vercel Cron 04:00 UTC] -->|GET /api/cron/maintenance| V
  P[Monitor de uptime] -->|GET /| H
  P -->|GET /api/health| V
```

| Plano | Estado | Persistencia | Escalado | Punto único de fallo |
|---|---|---|---|---|
| Estáticos | sin estado | `public_html/` + `releases/` | CDN del hosting/LiteSpeed | DNS, TLS, disco del hosting |
| API | sin estado (efímero) | ninguna | invocaciones concurrentes de Vercel | Vercel (región única) |
| Datos | persistente | Neon (autosuspend) | vertical, capa gratuita | Neon |
| Correo | tercero | ninguna | — | Resend |

**Sin estado en el API:** rate limit e idempotencia viven en Postgres, no en memoria, porque dos invocaciones simultáneas pueden caer en máquinas distintas (`03-contratos-api.md` §14.4).

---

## 3. Plano A · Hostinger (frontend estático)

### 3.1 Contenido desplegado

El artefacto es **el contenido completo de `dist/`**, incluidos archivos con punto:

```text
public_html/
├─ .htaccess                 # deploy/.htaccess + dominio resuelto + hashes CSP del build
├─ index.html                # /
├─ 404.html                  # ErrorDocument 404
├─ robots.txt  sitemap.xml  site.webmanifest  favicon.svg  theme-init.js
├─ version.json              # versión del release (VITE_APP_VERSION o package.json)
├─ proyectos/index.html  proyectos/<slug>/index.html
├─ sobre-mi/  servicios/  contacto/  contacto/gracias/  privacidad/
├─ assets/<hash>.js|.css|.woff2     # inmutables
├─ cv/<archivo>.pdf                 # X-Robots-Tag: noindex
├─ og/<slug>.jpg                    # 1200×630
└─ img/                             # variantes generadas en build
```

No se despliega nada más: `api/` viaja a Vercel por su propio camino y `node_modules/`, `src/` y `db/` nunca se publican.

### 3.2 Estructura de release en el hosting

```text
/home/<usuario>/                     # raíz del plan (fuera del web root)
├─ public_html/                      # única carpeta servida
├─ releases/
│  ├─ backup-YYYYMMDD-HHMM/          # copia completa previa a cada publicación
│  └─ backup-YYYYMMDD-HHMM.zip       # la misma copia comprimida (rollback rápido)
└─ .htpasswd                         # sólo si se habilita staging (ver 03-entornos.md)
```

- `public_html/` se **sobrescribe** en cada release; nunca se edita a mano.
- Se conservan las **2 releases anteriores**; la tercera se borra para no consumir cuota.
- Si el plan permite cambiar el `document root` en hPanel, es válido publicar en `releases/<n>/` y apuntar el dominio allí; el rollback consiste entonces en cambiar el `document root`. Esto es **opcional**; el procedimiento por defecto no lo necesita.

### 3.3 Runtime y servidor

| Aspecto | Valor |
|---|---|
| Runtime servido | Apache 2.4 o LiteSpeed compatible (AS-01) |
| Lenguaje de aplicación | ninguno (sólo estáticos; PHP no se usa) |
| Módulos requeridos | `mod_headers`, `mod_rewrite`, `mod_setenvif`, `mod_mime`, `mod_deflate` (opcional), `mod_authz_core` |
| Codificación | UTF-8 forzado por `AddDefaultCharset` |
| Directorio | `DirectoryIndex index.html`, `Options -Indexes`, `Options -MultiViews` |
| Errores | `ErrorDocument 404 /404.html`; sin catch-all al SPA |
| TLS | Let's Encrypt administrado por hPanel, renovación automática |

Si un módulo no existe, el bloque `IfModule` correspondiente se ignora: el sitio sigue sirviendo HTML, sólo se pierde el ajuste (caché fina o compresión). Ningún `Header`/`SetEnvIf` vive fuera de su `IfModule`, de modo que un módulo ausente no puede provocar un 500.

### 3.4 Red, cabeceras y caché

Todo se define en `deploy/.htaccess` (fuente única, copiada al artefacto):

| Directiva | Valor | Verificación |
|---|---|---|
| HSTS | `max-age=31536000` (sin `includeSubDomains`, sin `preload`) | `curl.exe -sI /` |
| CSP | `default-src 'self'; script-src 'self' <hashes SHA-256 del build>; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://api.<dominio>; form-action 'self' https://api.<dominio>; frame-ancestors 'none'; frame-src 'none'; base-uri 'self'; object-src 'none'; …` | cabecera + consola del navegador sin violaciones |
| `X-Content-Type-Options` | `nosniff` | cabecera |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | cabecera |
| `X-Frame-Options` | `DENY` | cabecera |
| `Permissions-Policy` | cámara, micrófono, geolocalización, pago, USB… deshabilitados | cabecera |
| HTML/XML/TXT/JSON | `max-age=0, must-revalidate` | evita HTML obsoleto de LiteSpeed (RT-07) |
| `/assets/*` | `public, max-age=31536000, immutable` | nombre con hash |
| `/fonts/*` | `public, max-age=604800, must-revalidate` | nombre sin hash; se revalida semanalmente |
| `/cv/*` | `max-age=3600, must-revalidate` + `X-Robots-Tag: noindex` | cabecera |
| `/og/*`, `/img/*` | `public, max-age=604800` | cabecera |
| Compresión | DEFLATE/Brotli si el host lo soporta; LiteSpeed comprime en servidor | `curl.exe --compressed -sI` |

`[DOMINIO]` se sustituye en el build (`SITE_DOMAIN`). Si quedara el marcador, el navegador bloquearía el `fetch` y el envío del formulario: la checklist de release lo detecta con un `grep`.

**Cómo se materializa la CSP (estado real):** `deploy/.htaccess` es la **plantilla**: contiene `script-src 'self'` y el marcador de dominio. En cada build, `postbuild` (`scripts/postbuild.ts`):

1. Sustituye el marcador por el host real (`SITE_DOMAIN` o, en su defecto, el host de `VITE_SITE_URL`; por defecto `example.com`).
2. Calcula el **SHA-256 de cada script inline ejecutable** del HTML prerenderizado (excluye JSON-LD y `text/plain`) y los inyecta en `script-src` como `'sha256-…'`.
3. Falla el build si no encuentra scripts inline o si queda el marcador.

Consecuencias operativas:

- **Los hashes no se editan a mano ni se versionan.** Cambian con cada build; el `.htaccess` publicado es un artefacto, no una fuente.
- No se debe “corregir” una CSP en producción editando `public_html/.htaccess`: se corrige en `deploy/.htaccess` o en `postbuild` y se republica.
- Comparar dos builds por sus hashes no tiene sentido; comparar por **estructura** (directivas y dominio) sí.
- `beasties` (critical CSS inline) está **desactivado**: el CSS se sirve como archivo externo único, por lo que `style-src 'self'` se cumple y no hace falta hash de estilos. Verificado en el artefacto: sin `<style>` en el HTML.
- `scripts/release-htaccess.mjs` quedó **obsoleto**: sobrescribe `dist/.htaccess` con la plantilla (sin hashes y con marcador). **No ejecutarlo después del build**; está reportado para eliminarlo.

**Noindex provisional:** mientras el contenido tenga `[PENDIENTE]`, el bloque 9 de `.htaccess` envía `X-Robots-Tag: noindex, nofollow` en todas las respuestas. Se retira en el release final (procedimiento en `04-release.md` §9).

### 3.5 Límites del plan que condicionan la operación

| Límite | Consecuencia | Mitigación |
|---|---|---|
| Sin proceso Node persistente | el API no puede vivir aquí | API en Vercel (ADR-003) |
| Cron del plan limitado | no se usa | cron de Vercel (diario) |
| Correo saliente con reputación pobre y cuota compartida | notificaciones poco fiables | Resend con dominio verificado (ADR-011) |
| Caché LiteSpeed puede servir HTML viejo | contenido obsoleto tras publicar | `must-revalidate` + purga manual en hPanel |
| FTP/File Manager como única vía de publicación | release manual propensa a error | artefacto verificado + copia previa + smoke test (RT-06) |
| Almacenamiento del plan `[PENDIENTE]` | limita cuántas releases se conservan | 2 releases + borrado de la anterior |
| Sin acceso remoto fiable a MySQL | no se usa MySQL | Postgres en Neon (ADR-004) |

---

## 4. Plano B · Vercel (API)

### 4.1 Configuración declarada

`vercel.json` (en la raíz del repositorio):

| Clave | Valor | Motivo |
|---|---|---|
| `installCommand` | `npm ci` | instalación reproducible desde el lockfile |
| `functions["api/**/*.ts"].maxDuration` | `10` | techo de plataforma; el handler aplica deadlines internos por ruta (contacto 9 s, health 2 s, cron 8 s) y responde `503` antes del límite (`03-contratos-api.md` §7.2) |
| `functions["api/**/*.ts"].memory` | `512` MB | suficiente para Zod + driver HTTP |
| `crons` | `0 4 * * *` → `/api/cron/maintenance` | purga diaria de retención |
| `headers` | `nosniff`, `no-referrer`, `X-Frame-Options: DENY`, `default-src 'none'`, HSTS, `Cache-Control: no-store` | el API nunca se cachea ni se enmarca |
| CORS | **no** se declara aquí | lo emite el handler según `ALLOWED_ORIGINS` (`03-contratos-api.md` §3.1) |
| Rewrites del frontend | **ninguno** | el frontend vive en Hostinger |

> **Cómo se fija Node 22 (verificado contra el esquema oficial de `vercel.json`):** la clave `functions[].runtime` del esquema actual espera el **nombre de un paquete de runtime** (`@vercel/node@<versión>`), no el identificador heredado `nodejs22.x`; por eso no se declara. Node 22 se garantiza por dos vías que sí están en el repositorio y en el panel:
>
> 1. `package.json` → `engines.node: ">=22.11"` (ya presente; lo respeta Vercel al elegir la versión de Node).
> 2. *Project Settings → Node.js Version* = `22.x` (verificación manual en la checklist de release).
>
> Si en el futuro se quisiera anclar el runtime como paquete, el valor sería `@vercel/node@<versión exacta>`; hoy sería complejidad sin beneficio.

### 4.2 Ajustes que viven en el panel (no en el repositorio)

| Ajuste | Valor esperado | Dónde |
|---|---|---|
| Framework Preset | Other (no Next.js) | Project Settings |
| Build Command | el que evite publicar el frontend en Vercel (`[PENDIENTE]` confirmar en el primer deploy) | Project Settings |
| Root Directory | raíz del repositorio | Project Settings |
| Node.js Version | 22.x | Project Settings |
| Dominio | `api.[DOMINIO]` (CNAME) | Domains |
| Variables de entorno | ver §7 | Environment Variables |
| Región de funciones | la más cercana a la rama de Neon (por defecto `iad1`) | Functions |

El despliegue de funciones lo ejecuta el `lead` (o el autor) con aprobación; este repositorio **no** contiene un job de deploy.

### 4.3 Superficie expuesta

| Ruta | Métodos | Auth | Límite / cache |
|---|---|---|---|
| `/api/contact` | `POST`, `OPTIONS` | origen + rate limit (IP 5/10 min, email 3/h) | `no-store` |
| `/api/health` | `GET`, `HEAD` | ninguna | 60/min por IP; `no-store` |
| `/api/cron/maintenance` | `GET` | `Authorization: Bearer [CRON_SECRET]` | `no-store` |
| cualquier otra bajo `/api/` | — | — | catch-all: 404 `not_found` |

No hay rutas de lectura de mensajes, ni auth de usuario, ni panel (REQ-18 fuera de alcance). El monitor externo consulta `/api/health` cada 5 min (12/h), muy por debajo del límite.

### 4.4 Límites de Vercel Hobby relevantes

| Límite | Valor aproximado | Riesgo | Mitigación |
|---|---|---|---|
| Uso comercial | prohibido en Hobby | RT-03 | sitio personal; si se monetiza → plan pago o Cloudflare Workers (handlers web-standard) |
| Invocaciones / GB-hora | ~1 M / ~100 GB-h al mes | muy holgado para ≤ 100 contactos/mes | monitor de consumo en el panel |
| Cron jobs | 2 por proyecto, **una ejecución diaria**; la hora es aproximada | purga puede correr tarde | ventana de 24 h del throttle absorbe el retraso |
| Logs | retención corta en Hobby | poca trazabilidad histórica | `X-Request-Id` + indicadores SQL manuales |
| Cold start | cientos de ms (función + Neon) | RT-01 | bundle mínimo, driver HTTP, timeout cliente 10 s |

---

## 5. Plano C · Neon (PostgreSQL)

| Aspecto | Valor |
|---|---|
| Motor | PostgreSQL 17 gestionado |
| Ramas | `main` (producción) y `dev` (desarrollo y pruebas) |
| Conexión del API | cadena **pooled** (`DATABASE_URL`) sobre TLS, driver HTTP `@neondatabase/serverless` |
| Conexión de mantenimiento | cadena **directa/unpooled** para `psql`, `pg_dump` y migraciones |
| Extensiones | ninguna requerida (`pgcrypto` sólo si el backend lo necesita) |
| Tablas | `contact_messages`, `contact_throttle`, `schema_migrations` |
| Límites Free | ~0,5 GB de almacenamiento, autosuspend tras inactividad, ventana de restauración corta, sin PITR de largo plazo |
| Acceso público | **no** hay endpoint Postgres abierto; sólo credenciales en el panel de Vercel |

Consecuencias operativas:

1. **Autosuspend**: la primera consulta tras inactividad cuesta ~100–300 ms. Aceptable con ≤ 100 contactos/mes.
2. **Sin backups de largo plazo**: `pg_dump` mensual manual obligatorio (`04-release.md` §12).
3. **Migraciones**: sólo hacia adelante, compatibles con la versión anterior del código; no hay *down migrations* (3 tablas, YAGNI). Herramientas del repositorio: `npm run db:migrate` (aplica pendientes, idempotente) y `npm run db:status` (lista aplicadas/pendientes); ambas leen `DATABASE_URL` y nunca la imprimen.
4. **Volumen real esperado**: pocos MB al año; la cuota de 0,5 GB no es un riesgo.

---

## 6. Plano D · Resend y DNS de correo

| Aspecto | Valor |
|---|---|
| Envío | HTTP API (`POST https://api.resend.com/emails`) desde el handler |
| Remitente | `[CONTACT_FROM_EMAIL]` con dominio verificado |
| Destino | `[CONTACT_TO_EMAIL]` (buzón del autor) |
| `replyTo` | el email del visitante |
| Cuota Free | ~3.000 correos/mes, ~100/día |
| Desacoplamiento | el correo se envía **después** del `COMMIT`; si falla, `notified_at` queda `NULL` y el cron reintenta (máx. 5) |
| Modo local | `EMAIL_DRIVER=log` (no envía nada) |

Registros DNS necesarios (los **valores exactos** los entrega el panel de Resend al añadir el dominio; no se inventan aquí):

| Tipo | Nombre | Valor | Función | Estado |
|---|---|---|---|---|
| TXT | `@` | `v=spf1 include:<valor SPF que entrega Resend> ~all` | SPF: autoriza los servidores de envío | `[PENDIENTE]` |
| TXT | `resend._domainkey` | `<clave pública DKIM que entrega Resend>` | DKIM: firma del mensaje | `[PENDIENTE]` |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:dmarc@[DOMINIO]; pct=100; adkim=r; aspf=r` | DMARC: política y reportes | `[PENDIENTE]` |
| MX / TXT | los que indique Resend para su subdominio de envío | — | devolución de rebotes, si se activa | `[PENDIENTE]` |

> **No se usa `include:_spf` genérico ni se copian valores de memoria.** El valor de SPF se toma del panel del proveedor y se publica tal cual; un SPF inventado provoca que el correo del autor caiga en spam (RT-08).
>
> Secuencia recomendada: publicar DMARC con `p=none` durante 2–4 semanas, revisar los reportes y pasar a `p=quarantine`. `p=reject` sólo cuando el dominio lleve meses sin rebotes anómalos.

Procedimiento y verificación completos: `04-release.md` §13.

---

## 7. Variables de entorno

Nombres exactos y ubicación. **Ningún valor real aparece en el repositorio**; `.env.example` sólo contiene marcadores.

### 7.1 Frontend (públicas, se incrustan en el bundle)

| Variable | Ejemplo seguro | Dónde se define |
|---|---|---|
| `VITE_SITE_URL` | `https://example.com` en CI, `https://[DOMINIO]` en release | build |
| `VITE_API_BASE_URL` | `https://api.example.com` en CI, `https://api.[DOMINIO]` en release | build |
| `VITE_APP_VERSION` | `0.1.0` (o `0.0.0-ci`) | build |

Prohibido el prefijo `VITE_` para cualquier valor sensible: Vite lo incrusta en JS público y `verify:build` escanea el artefacto.

### 7.2 API (secretas salvo indicación)

| Variable | Secreto | Uso |
|---|---|---|
| `DATABASE_URL` | **sí** | Postgres pooled con TLS |
| `RESEND_API_KEY` | **sí** | envío de notificación |
| `CONTACT_TO_EMAIL` | **sí** (dato personal) | destino |
| `CONTACT_FROM_EMAIL` | no | remitente verificado |
| `CONTACT_FROM_NAME` | no | nombre visible |
| `IP_HASH_PEPPER` | **sí** | HMAC del bucket de rate limit |
| `ALLOWED_ORIGINS` | no | lista separada por comas |
| `CRON_SECRET` | **sí** | autoriza el cron (Vercel la envía como `Bearer` automáticamente si existe con ese nombre) |
| `EMAIL_DRIVER` | no | `resend` en producción, `log` en local |
| `APP_VERSION` | no | versión publicada; se devuelve en `/api/health` (`0.0.0` si falta) |

> Son **10** variables obligatorias en producción, más `POLICY_VERSION` **opcional** (si se define, el `policyVersion` recibido debe coincidir exactamente; ver `api/README.md`). Si falta una obligatoria, `/api/contact` y `/api/health` responden `503` sin revelar cuál falta (sólo log `request.bootstrap_failed`).

### 7.3 Mantenimiento (local, nunca en CI)

`NEON_DIRECT_URL` (cadena directa para `psql`/`pg_dump`), `FTP_HOST`, `FTP_USER`, `FTP_PASS`, `SITE_DOMAIN`. Se obtienen en el panel y se usan en la sesión del operador; no se escriben en archivos versionados.

---

## 8. Seguridad de la infraestructura

| Control | Implementación |
|---|---|
| TLS | Let's Encrypt por hPanel en `[DOMINIO]`; TLS automático de Vercel en `api.[DOMINIO]`. HTTP nunca sirve contenido (301) |
| HSTS | 1 año, sin `preload` (se añade cuando el sitio lleve meses estable) |
| Cabeceras | las de §3.4 y §4.1, verificadas en cada release |
| Exposición de ficheros | `FilesMatch "^\."` deniega `.htaccess`, `.env`, `.git`; `-Indexes` desactiva listados |
| CORS | lista blanca explícita por `ALLOWED_ORIGINS`; nunca `*` |
| Secretos | sólo en paneles; rotación documentada (ADR-010) |
| Cuentas | MFA obligatorio en GitHub, Vercel, Neon, Resend y Hostinger; una cuenta por servicio, sin reutilizar contraseña |
| Privilegios de BD | el usuario del API sólo necesita `SELECT/INSERT/UPDATE/DELETE` en 2 tablas; sin `CREATE`/`DROP` en producción |
| HTTP del API | `Cache-Control: no-store`, `default-src 'none'`, sin reflexión de entrada, SQL parametrizado |
| PII | ni IP ni user-agent en claro; sin PII en logs (lista blanca) |
| Artefacto | `verify:build` bloquea patrones de secreto (`sk_`, `re_`, `postgres://`, `DATABASE_URL`) |
| Cadena de suministro | acciones de CI fijadas por SHA, `permissions: contents: read`, `npm ci` con lockfile |

**Rotación de secretos** (procedimiento, no emergencia):

1. Generar el valor nuevo en el proveedor (Neon: nueva contraseña; Resend: nueva API key; `CRON_SECRET`/`IP_HASH_PEPPER`: cadena aleatoria ≥ 32 bytes).
2. Actualizar la variable en Vercel (todos los entornos).
3. Redesplegar las funciones (o esperar la propagación) y comprobar `/api/health` → 200.
4. Revocar el valor antiguo en el proveedor.
5. Rotar `IP_HASH_PEPPER` invalida los buckets de rate limit activos (efecto aceptado, ≤ 1 h).

---

## 9. Observabilidad

| Señal | Qué es | Dónde se ve |
|---|---|---|
| `X-Request-Id` | UUID v4 por petición, mismo id en logs | cabecera de respuesta + logs de Vercel |
| Log estructurado | `{ts, level, event, requestId, route, method, status, durationMs, errorCode}` | Vercel → Logs |
| `/api/health` | `status` (`ok`/`degraded`), `db`, `email`, `version`, `checkedAt` | monitor + manual |
| Monitor de uptime | `GET https://[DOMINIO]/` cada 5 min + `GET https://api.[DOMINIO]/api/health` con keyword `"db":"up"` | panel del monitor, alerta por email |
| Indicadores SQL | mensajes/día, `notified_at IS NULL`, tamaño de tablas | consola de Neon (`02-modelo-datos.md` §9.4) |
| Consumo | invocaciones, GB-hora, correos enviados | paneles de Vercel / Resend / Neon |

Reglas: **nunca** se registran nombre, email, mensaje, IP ni user-agent. Un fallo reportado por un visitante se investiga con su `X-Request-Id`, sin pedirle datos.

---

## 10. Recursos y presupuesto

| Recurso | Consumo esperado | Límite | Margen |
|---|---|---|---|
| Tráfico del sitio | decenas de visitas/día | plan del hosting | alto |
| Artefacto | ~1–2 MB + CV + OG | disco del plan | alto |
| Invocaciones del API | ≤ 100/mes + 30 cron | ~1 M/mes | muy alto |
| Correos | ≤ 100/mes + pruebas | 3.000/mes, 100/día | alto |
| Almacenamiento BD | < 50 MB/año | 0,5 GB | alto |
| Backup mensual | < 5 MB comprimido | disco local del autor | alto |

**Coste recurrente del MVP: 0 €** además del dominio y el hosting ya asumidos.

---

## 11. Puntos de fallo y comportamiento esperado

| Fallo | Efecto visible | Detección | Respuesta |
|---|---|---|---|
| Hostinger caído | sitio no responde; el API sigue vivo | monitor `/` | esperar al proveedor; comunicar; el artefacto es portable a otro hosting |
| Vercel caído | formulario no envía; el resto del sitio funciona | monitor `/api/health` | el formulario muestra el email alternativo (US-11) |
| Neon caído o autosuspend fallido | `503 service_unavailable` | `/api/health` → `db:down` | revisar panel de Neon; reintento del visitante |
| Resend caído | el mensaje se guarda, no se notifica | `notified_at IS NULL` | el cron reintenta; revisar manualmente |
| TLS caducado | aviso de navegador, HSTS agrava | monitor con comprobación de certificado | renovar en hPanel; forzar renovación |
| CSP mal configurada | formulario bloqueado o estilos ausentes | consola del navegador | reconstruir (los hashes se recalculan en cada build); nunca editar el `.htaccess` publicado |
| Cuota de Resend agotada | sin notificaciones | panel de Resend | revisar volumen; plan B Brevo |
| Dominio mal apuntado | 404 del hosting o sitio de parking | smoke test | corregir DNS (TTL bajo antes del cambio) |

Runbooks concretos: `04-release.md` §17.

---

## 12. Requisitos de red

| Origen | Destino | Puerto | Notas |
|---|---|---|---|
| Internet | Hostinger | 443 (y 80 sólo para 301) | firewall del hosting |
| Internet | Vercel | 443 | gestionado por Vercel |
| Vercel | Neon | 5432/TLS (driver HTTP) | salida dinámica; no se abre ningún rango de entrada |
| Vercel | `api.resend.com` | 443 | salida |
| Operador | Hostinger | 21/FTPS o 22/SFTP | sólo desde su red; credenciales en el panel |
| Operador | Neon | 5432 | para `psql`, migraciones y `pg_dump` |
| GitHub Actions | npm registry | 443 | instalación de dependencias |

No se abre ningún puerto entrante en la base de datos ni se publica un endpoint de administración.

---

## 13. Trazabilidad con la arquitectura

| Decisión | Documento | Implementación aquí |
|---|---|---|
| Estáticos en `public_html`, sin catch-all | ADR-005 | `deploy/.htaccess`, §3 |
| API en Vercel Node 22, `maxDuration` 10 | ADR-003 | `vercel.json`, §4 |
| Postgres gestionado fuera del hosting | ADR-004 | §5 |
| Correo por HTTP API con dominio verificado | ADR-011 | §6 |
| Retención 12 meses + throttle 24 h | ADR-012 | §5, `04-release.md` §15 |
| Secretos sólo en paneles | ADR-010 | §7, §8 |
| CI sin deploy | AGENTS.md | `.github/workflows/ci.yml`, `02-ci-cd.md` |
| Presupuesto 0 € | C-4 | §10 |
