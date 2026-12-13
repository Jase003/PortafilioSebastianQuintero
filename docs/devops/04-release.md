# 04 · Release, smoke tests, rollback y runbooks

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.0 · **Fecha:** 2026-12-13
**Autor:** `devops` · **Estado:** listo para ensayo por `lead`
**Base:** ADR-005 (despliegue/rollback), ADR-010 (secretos), ADR-011 (correo), ADR-012 (retención), `05-plan-implementacion.md` H9.

> Todo lo que sigue lo ejecuta **una persona** (el autor, coordinado por el `lead`) en Windows/PowerShell, salvo donde se indique bash. `devops` prepara y valida; no despliega. Ningún comando de este documento se ha ejecutado todavía contra producción.

---

## 0. Resumen

| Fase | Duración esperada |
|---|---|
| Precondiciones y build verificado | 10 min |
| Backup de la release actual | 3 min |
| Publicación en Hostinger + purga de caché | 5 min |
| API en Vercel (si cambió) | 5 min |
| Smoke tests | 5 min |
| **Total** | **~30 min** (rollback: ≤ 5 min) |

Releases numeradas: `<YYYYMMDD-HHMM>`. El artefacto es el contenido completo de `dist/`; se publica una sola vez y se promueve tal cual.

---

## 1. Roles y precondiciones

| Quién | Qué hace |
|---|---|
| `lead` | autoriza, ejecuta Git (commit/tag), solicita la publicación, confirma el resultado |
| autor | opera hPanel (Hostinger), Vercel, Neon, Resend y DNS |
| `qa` | ejecuta/valida los smoke tests y archiva evidencia en `docs/qa/` |
| `revisor` | audita que el artefacto publicado coincide con el verificado |

**No se publica si:**

- `npm run ci` no está en verde en la rama del release.
- `STRICT_CONTENT=1` falla (queda `[PENDIENTE]`).
- Hay hallazgos abiertos bloqueantes/majors de `qa` o `revisor`.
- No existe una release anterior restaurable (backup verificado).
- El `lead` no ha dado la aprobación explícita de publicación.

---

## 2. Congelar y preparar

```powershell
git status --short                 # debe estar limpio salvo lo ya comiteado
git log --oneline -5               # identificar el commit del release
node -v                            # >= 22.11 (CI fija 22.x)
npm ci
```

1. Anotar el commit en la checklist (`05-checklist-release.md`).
2. Fijar la versión en `package.json` (`version`) — lo hace el `lead` — y reflejarla en `VITE_APP_VERSION` (build) y `APP_VERSION` (Vercel).
3. Verificar que `.env` local no se va a comitear (`git status` no debe mostrarlo).
4. Avisar si hay cambios de API: determinan si hay que desplegar Vercel.
5. Si hay migraciones pendientes: `npm run db:status` contra la rama correspondiente y planificarlas **antes** del código (§11).

---

## 3. Construir y verificar el artefacto

```powershell
Remove-Item -Recurse -Force dist -ErrorAction SilentlyContinue

$env:STRICT_CONTENT = '1'                    # obligatorio en release
$env:SITE_DOMAIN = '[DOMINIO]'               # host real, sin https:// ni barra final
$env:VITE_SITE_URL = 'https://[DOMINIO]'
$env:VITE_API_BASE_URL = 'https://api.[DOMINIO]'
$env:VITE_APP_VERSION = '<version de package.json>'

npm run ci          # build + postbuild (dominio, hashes CSP, .htaccess, 404.html) + verify:build
```

> `postbuild` ya hace todo lo que antes se hacía a mano: normaliza el `<title>`, resuelve `[DOMINIO]` (desde `SITE_DOMAIN` o el host de `VITE_SITE_URL`), **calcula e inyecta los hashes SHA-256 de los scripts inline** en `script-src`, copia el `.htaccess` y genera `404.html`. **No se ejecuta `scripts/release-htaccess.mjs`**: quedó obsoleto y sobrescribiría el `.htaccess` con la plantilla (sin hashes y con marcador).

Comprobaciones obligatorias antes de subir nada:

```powershell
# 1. El .htaccess del artefacto no conserva marcadores
Select-String -Path dist/.htaccess -Pattern '\[DOMINIO\]' -SimpleMatch     # debe devolver nada

# 2. La CSP es del build actual: hashes presentes y sin unsafe-inline en script-src
Select-String -Path dist/.htaccess -Pattern "script-src 'self' 'sha256-"
Select-String -Path dist/.htaccess -Pattern 'unsafe-inline'                # sólo comentarios; nunca dentro de script-src

# 3. No quedan pendientes de contenido
Select-String -Path dist -Pattern '\[PENDIENTE\]' -Recurse                 # debe devolver nada

# 4. Existe el 404 y un HTML por ruta
Get-ChildItem dist -Filter *.html -Recurse | Select-Object FullName
Test-Path dist/404.html                                                    # True

# 5. Sin rastro de secretos en el artefacto
Select-String -Path dist -Pattern 'postgres://','sk_','re_[A-Za-z0-9]','DATABASE_URL' -Recurse  # nada

# 6. Cabeceras esperadas presentes en el .htaccess
Select-String -Path dist/.htaccess -Pattern 'Strict-Transport-Security','Content-Security-Policy','ErrorDocument 404','Options -MultiViews','DirectoryIndex index.html'

# 7. Sin CSS ni JavaScript inline en el HTML (la CSP no admite 'unsafe-inline')
Get-ChildItem dist -Filter *.html -Recurse | Select-String -Pattern '<style','onload=','onclick=','javascript:'
# esperado: sin resultados (el único script del head es /theme-init.js externo)
```

> **Excepción legítima:** el `<script type="application/ld+json">` de JSON-LD sí puede aparecer: es un bloque de datos, no código ejecutable, y CSP no lo bloquea.
>
> **Nunca** se “arregla” la CSP editando `dist/.htaccess` ni `public_html/.htaccess`: los hashes cambian en cada build. Se corrige la plantilla o el `postbuild` y se vuelve a construir.

Si cualquiera falla: **detener**. No se publica un artefacto que no pasa sus gates.

Artefacto listo: la carpeta `dist/` completa (incluye `.htaccess`). Comprimirla para el backup del release que se va a publicar:

```powershell
Compress-Archive -Path dist/* -DestinationPath "release-$(Get-Date -Format 'yyyyMMdd-HHmm').zip" -Force
```

> `Compress-Archive` **no** incluye archivos con punto de forma fiable. Para el backup de publicación use 7-Zip (`7z a release-<n>.zip .\dist\* -r -x!*.map` desde dentro de `dist`) o suba los archivos directamente. El `.htaccess` se sube siempre y se verifica después con `curl.exe`.

---

## 4. Backup de la release en producción

Antes de tocar `public_html`:

**Opción A — hPanel (por defecto)**

1. *Administrador de archivos* → entrar en `public_html`.
2. Seleccionar todo (incluidos archivos ocultos) → *Comprimir* → `backup-<YYYYMMDD-HHMM>.zip`.
3. Mover el ZIP a `/releases/` (fuera del web root).
4. Confirmar que el ZIP abre y contiene `index.html` y `.htaccess`.

**Opción B — línea de comandos (si hay lftp configurado)**

```bash
lftp -c "set ssl:verify-certificate yes; open -u $FTP_USER,$FTP_PASS ftp://[HOST]; mirror --verbose public_html/ releases/backup-$(date +%Y%m%d-%H%M)/"
```

Requisito: **dos releases anteriores** conservadas. Si ya hay dos, borrar la más antigua ahora (no después).

---

## 5. Publicar el artefacto en Hostinger

### 5.1 Orden de subida (importa)

1. `assets/`, `fonts/`, `img/`, `og/`, `cv/` (contenido nuevo primero: el HTML nuevo los referencia).
2. HTML de rutas (`index.html`, `proyectos/…`, `sobre-mi/…`, `servicios/…`, `contacto/…`, `privacidad/…`).
3. `404.html`, `robots.txt`, `sitemap.xml`, `site.webmanifest`, favicons, `theme-init.js`.
4. **Al final** `.htaccess`.

Subir el `.htaccess` al final evita que, durante unos segundos, el HTML viejo se sirva con reglas nuevas (o al revés).

### 5.2 Opción A — Administrador de archivos (recomendado sin herramientas)

1. Comprimir `dist/` en local sin la carpeta contenedora (contenido en la raíz del ZIP).
2. Subir el ZIP a `public_html/`.
3. *Extraer* sobreescribiendo. Verificar que `.htaccess` quedó actualizado (fecha de modificación).
4. Borrar el ZIP del web root.

### 5.3 Opción B — lftp (repetible)

```bash
# primero en seco, para ver exactamente qué se borraría/sobrescribiría
lftp -c "set ssl:verify-certificate yes; open -u $FTP_USER,$FTP_PASS ftp://[HOST]; mirror -R --delete --dry-run --verbose dist/ public_html/"

# luego real
lftp -c "set ssl:verify-certificate yes; open -u $FTP_USER,$FTP_PASS ftp://[HOST]; mirror -R --delete --verbose dist/ public_html/"
```

`--delete` es necesario para retirar HTML de proyectos eliminados. El `--dry-run` previo es obligatorio: si lista archivos inesperados, detenerse.

### 5.4 Verificación de subida

```powershell
curl.exe -sS -o NUL -w "raiz: %{http_code}`n" https://[DOMINIO]/
curl.exe -sS https://[DOMINIO]/robots.txt | Select-Object -First 3
curl.exe -sS -o NUL -w "sitemap: %{http_code}`n" https://[DOMINIO]/sitemap.xml
```

---

## 6. Purga de caché

| Capa | Acción |
|---|---|
| LiteSpeed (Hostinger) | hPanel → *Rendimiento* → *Vaciar caché* (o "Purge all") |
| CDN Cloudflare (si está activo) | *Caching* → *Purge Everything* |
| Navegador del operador | ventana privada para el smoke test (evita caché local) |

El HTML se sirve con `max-age=0, must-revalidate`, así que la caché del servidor no debería servir contenido viejo; la purga es una red de seguridad barata (RT-07).

---

## 7. Desplegar el API (sólo si cambió `api/**`, `shared/**`, `db/**` o `vercel.json`)

Lo ejecuta el `lead` con la CLI ya autenticada:

```bash
vercel pull --yes --environment=production
vercel build --prod
vercel deploy --prebuilt --prod
```

Antes del primer deploy de cada release, confirmar en el panel:

1. *Settings → Node.js Version* = 22.x.
2. Variables de entorno completas (**10**, ver `01-infraestructura.md` §7.2 y `api/README.md`) en **Production** (y las públicas en Preview si se usa). Incluye `APP_VERSION` con la versión del release y `EMAIL_DRIVER=resend`.
3. `CRON_SECRET` presente: Vercel la envía automáticamente como `Authorization: Bearer …` al cron.
4. Dominio `api.[DOMINIO]` verificado (CNAME activo, TLS emitido).

Verificación **obligatoria** (no basta con que el endpoint exista):

```powershell
curl.exe -sS -o NUL -w "health: %{http_code}`n" https://api.[DOMINIO]/api/health
# esperado: health: 200

curl.exe -sS https://api.[DOMINIO]/api/health
# esperado: {"ok":true,"data":{"status":"ok","db":"up","email":"configured","version":"<version del release>","checkedAt":"..."}}
```

Criterio de aceptación del healthcheck: **`200` con `db: up`** y `version` igual a la publicada. Si responde `503`, `db: down` o `email: missing`, el release del API **no se acepta** (rollback del API, §10.3).

---

## 8. Smoke tests (obligatorios, en ventana privada)

Ejecutar en orden. Cada línea tiene un resultado esperado; si uno falla → evaluar rollback (§10).

**Pasada rápida automática** (contenido y estados de las 9 páginas, 404 real, sitemap, robots; 13 comprobaciones):

```powershell
$env:BASE_URL = 'https://[DOMINIO]'
npm run smoke
```

Complementar siempre con las comprobaciones de cabeceras, redirecciones y API de los apartados siguientes: `npm run smoke` no inspecciona cabeceras ni redirecciones.

### 8.1 Sitio

```powershell
# 200 en la raíz
curl.exe -sS -o NUL -w "%{http_code}`n" https://[DOMINIO]/
# esperado: 200

# 404 real (la ruta se redirige a barra final y luego da 404)
curl.exe -sS -L -o NUL -w "%{http_code} %{url_effective}`n" https://[DOMINIO]/ruta-que-no-existe
# esperado: 404 https://[DOMINIO]/ruta-que-no-existe/

# redirección de barra final
curl.exe -sS -o NUL -D - https://[DOMINIO]/proyectos | Select-String -Pattern "HTTP/|location"
# esperado: 301 y location: https://[DOMINIO]/proyectos/

# www → sin www
curl.exe -sS -o NUL -D - https://www.[DOMINIO]/ | Select-String -Pattern "HTTP/|location"
# esperado: 301 y location: https://[DOMINIO]/

# http → https
curl.exe -sS -o NUL -D - http://[DOMINIO]/ | Select-String -Pattern "HTTP/|location"
# esperado: 301 y location: https://[DOMINIO]/

# cabeceras de seguridad
curl.exe -sSI https://[DOMINIO]/ | Select-String -Pattern `
  "strict-transport-security|content-security-policy|x-content-type-options|referrer-policy|permissions-policy|x-frame-options|cache-control|x-robots-tag"
# esperado: las 8 presentes; X-Robots-Tag sólo si el noindex provisional sigue activo

# activo con hash: inmutable
curl.exe -sSI https://[DOMINIO]/assets/<hash>.js | Select-String "cache-control"
# esperado: public, max-age=31536000, immutable

# CV no indexable
curl.exe -sSI https://[DOMINIO]/cv/<archivo>.pdf | Select-String -Pattern "x-robots-tag|content-type"
# esperado: X-Robots-Tag: noindex  y  Content-Type: application/pdf

# compresión (si el host la ofrece)
curl.exe -sSI --compressed -H "Accept-Encoding: gzip, br" https://[DOMINIO]/assets/<hash>.css | Select-String "content-encoding"
# esperado: gzip o br (si no aparece, el host no comprime: documentarlo, no es bloqueante)

# versión publicada (debe coincidir con APP_VERSION de /api/health)
curl.exe -sS https://[DOMINIO]/version.json
```

### 8.2 API

```powershell
# salud
curl.exe -sS https://api.[DOMINIO]/api/health
# esperado: 200 con status=ok, db=up, email=configured

# preflight CORS desde el origen permitido
curl.exe -sS -o NUL -D - -X OPTIONS https://api.[DOMINIO]/api/contact `
  -H "Origin: https://[DOMINIO]" `
  -H "Access-Control-Request-Method: POST" `
  -H "Access-Control-Request-Headers: content-type,idempotency-key"
# esperado: 204 + Access-Control-Allow-Origin: https://[DOMINIO] + Vary: Origin

# origen no permitido
curl.exe -sS -o NUL -w "%{http_code}`n" -X OPTIONS https://api.[DOMINIO]/api/contact -H "Origin: https://evil.example"
# esperado: 403

# cron sin credencial
curl.exe -sS -o NUL -w "%{http_code}`n" https://api.[DOMINIO]/api/cron/maintenance
# esperado: 401

# cron con credencial (variable sólo en la sesión)
curl.exe -sS -H "Authorization: Bearer $env:CRON_SECRET" https://api.[DOMINIO]/api/cron/maintenance
# esperado: 200 con purgedMessages/purgedThrottle/notificationsRetried/notificationsFailed
```

### 8.3 Formulario (extremo a extremo, con datos propios)

```powershell
# 1. Envío válido
@'
{"name":"Prueba de release","email":"[EMAIL-DEL-AUTOR]","reason":"other","message":"Mensaje de prueba del smoke test de release. Se elimina al terminar.","consent":true,"policyVersion":"[VERSION-DE-POLITICA]","website":"","formElapsedMs":45000}
'@ | Set-Content -Encoding utf8 smoke-contact.json

curl.exe -sS -X POST https://api.[DOMINIO]/api/contact `
  -H "Content-Type: application/json" `
  -H "Origin: https://[DOMINIO]" `
  -H "Idempotency-Key: release-check-$(Get-Date -Format 'yyyyMMddHHmmss')" `
  --data-binary "@smoke-contact.json"
# esperado: 200 {"ok":true,"data":{"submissionId":"<uuid>","receivedAt":"...","duplicate":false}}

# 2. Reenvío con la MISMA clave: debe ser duplicado, no un segundo mensaje
#    (repetir el comando anterior sin cambiar el valor de Idempotency-Key)
# esperado: 200 con "duplicate":true

# 3. Envío inválido
'{"name":"a","email":"no-es-email","reason":"job","message":"corto","consent":false,"policyVersion":"2026-01-01"}' |
  Set-Content -Encoding utf8 smoke-invalid.json
curl.exe -sS -o NUL -w "%{http_code}`n" -X POST https://api.[DOMINIO]/api/contact `
  -H "Content-Type: application/json" -H "Origin: https://[DOMINIO]" --data-binary "@smoke-invalid.json"
# esperado: 422

# 4. Cuerpo demasiado grande (17 KB)
node -e "process.stdout.write(JSON.stringify({name:'Prueba',email:'a@b.co',reason:'other',message:'x'.repeat(17000),consent:true,policyVersion:'2026-01-01'}))" | Set-Content -Encoding utf8 smoke-big.json
curl.exe -sS -o NUL -w "%{http_code}`n" -X POST https://api.[DOMINIO]/api/contact `
  -H "Content-Type: application/json" -H "Origin: https://[DOMINIO]" --data-binary "@smoke-big.json"
# esperado: 413
```

### 8.4 Verificación en el navegador

1. Abrir `/contacto/` en ventana privada, consola abierta.
2. Enviar un mensaje real de prueba.
3. Confirmar: sin violaciones de CSP en consola, confirmación anunciada, fila creada (§8.5), correo recibido en el buzón del autor.
4. Alternar tema claro/oscuro: sin destello y persistente tras recargar.
5. Probar el formulario con JavaScript desactivado: envío → `303` a `/contacto/gracias/`.

### 8.5 Limpieza de los datos de prueba

En la consola SQL de Neon (rama `main`), inmediatamente después:

```sql
-- localizar las pruebas
select id, created_at, status, notified_at from contact_messages
where email = '[EMAIL-DEL-AUTOR]' order by created_at desc limit 5;

-- borrar las pruebas de release
delete from contact_messages
where idempotency_key like 'release-check-%';
```

Si la clave no se conservó, borrar por asunto y fecha exactos, revisando antes el `select`.

---

## 9. Retirar el `noindex` provisional

Sólo cuando el contenido es definitivo y el sitio debe indexarse (H7):

1. Confirmar que `Select-String -Path dist -Pattern '\[PENDIENTE\]' -Recurse` no devuelve nada.
2. En `deploy/.htaccess`, borrar el bloque marcado **9) NOINDEX GLOBAL PROVISIONAL** completo (desde el título del bloque hasta `FIN BLOQUE 9`).
3. Reconstruir (`§3`) y republicar (`§5`), con purga de caché (`§6`).
4. Verificar:

```powershell
curl.exe -sSI https://[DOMINIO]/ | Select-String "x-robots-tag"
# esperado: sin resultado (ninguna cabecera)
```

5. `robots.txt` debe permitir el rastreo y referenciar el sitemap; `/contacto/gracias/` conserva su `noindex` propio vía `<meta>`.

> Mientras el bloque exista, **no** se envía el sitemap a buscadores: indexar páginas con `noindex` consume cuota de rastreo sin beneficio.

---

## 10. Rollback (≤ 5 min)

### 10.1 Criterios objetivos para activarlo

| Señal | Umbral | Acción |
|---|---|---|
| `/` no responde 200 | inmediato | rollback |
| 404 devuelve 200 (soft 404) o 500 | inmediato | rollback |
| CSP rompe el sitio (formulario o tema) | inmediato | rollback |
| Cabeceras de seguridad ausentes | inmediato | rollback |
| HTML de una ruta muestra contenido de la versión anterior | tras purga, si persiste | rollback |
| Error de API `5xx` sistemático tras deploy del API | inmediato | rollback del API (Vercel → *Promote previous deployment*) |
| Página sin estilos o sin JS (assets 404) | inmediato | rollback |

No se "arregla en caliente" sobre producción: se revierte y se corrige en la rama.

### 10.2 Rollback del frontend (Hostinger)

**Opción A — Administrador de archivos (≈ 3 min)**

1. hPanel → *Administrador de archivos* → `releases/backup-<YYYYMMDD-HHMM>.zip` (la anterior).
2. Subir el ZIP a `public_html/` (si estaba fuera del web root).
3. *Extraer* sobreescribiendo.
4. Borrar el ZIP del web root.
5. Purgar caché (§6).

**Opción B — lftp (≈ 2 min)**

```bash
lftp -c "set ssl:verify-certificate yes; open -u $FTP_USER,$FTP_PASS ftp://[HOST]; mirror -R --delete --verbose releases/backup-<YYYYMMDD-HHMM>/ public_html/"
```

**Post-rollback obligatorio:**

```powershell
curl.exe -sS -o NUL -w "raiz: %{http_code}`n" https://[DOMINIO]/
curl.exe -sS -L -o NUL -w "404: %{http_code}`n" https://[DOMINIO]/ruta-que-no-existe
curl.exe -sSI https://[DOMINIO]/ | Select-String -Pattern "content-security-policy|strict-transport-security"
```

Registrar en la checklist: hora de inicio, hora de restauración, causa y evidencia.

### 10.3 Rollback del API (Vercel)

1. Vercel → *Deployments* → seleccionar el despliegue anterior en verde.
2. *⋯ → Promote to Production* (o *Rollback*).
3. Verificar `GET /api/health` → 200.
4. Si el cambio fue de esquema de BD: **no** revertir la migración; el código anterior debe ser compatible (ver §11).

### 10.4 Ensayo obligatorio (H9)

Antes del primer release público:

1. Publicar la versión N.
2. Ejecutar el rollback completo a N-1 cronometrándolo.
3. Confirmar sitio y 404 correctos.
4. Volver a publicar N.
5. Anotar la duración real en `docs/devops/05-checklist-release.md`.

Si el ensayo supera 5 min, simplificar el procedimiento (por ejemplo, dejar el ZIP de la release anterior ya subido a `public_html/` antes de necesitarlo).

---

## 11. Migraciones y datos

| Regla | Detalle |
|---|---|
| Compatibilidad hacia atrás | una migración no puede romper el código anterior: primero se añade (columna/tabla/índice), se despliega el código, y sólo después se limpia |
| Sin *down migrations* | el rollback de esquema es restaurar el backup o una migración compensatoria revisada (`02-modelo-datos.md` §8) |
| Backup antes de migrar | `pg_dump` (§12) obligatorio antes de cualquier cambio de esquema en `main` |
| Aprobación | la migración contra `main` la autoriza el `lead`; nunca desde CI ni desde un entorno local sin revisión |
| Verificación | `npm run db:status` (aplicadas/pendientes) y `npm run db:migrate`; ambos leen `DATABASE_URL` y nunca la imprimen. Si el pool rechaza DDL, usar la cadena directa de Neon en la misma variable |
| Datos de prueba | se borran al terminar (§8.5) |

---

## 12. Backups y restauración

### 12.1 Backup mensual (obligatorio: Neon Free no tiene PITR largo)

```powershell
# Cadena DIRECTA (unpooled) de Neon, sólo en la sesión del operador
$env:NEON_DIRECT_URL = '[SECRETO]'
$fecha = Get-Date -Format 'yyyyMMdd'
pg_dump --format=custom --no-owner --no-privileges --file="contact-$fecha.dump" $env:NEON_DIRECT_URL
```

Comprobación:

```powershell
pg_restore --list "contact-$fecha.dump" | Select-Object -First 20
```

Cifrado y custodia:

```powershell
7z a -p -mhe=on "contact-$fecha.7z" "contact-$fecha.dump"
Remove-Item "contact-$fecha.dump"
```

- Guardar fuera del repositorio (almacenamiento personal cifrado).
- **Borrar a los 90 días** (coherente con `02-modelo-datos.md` §9).
- Nunca en `dist/`, ni en el hosting, ni en el repositorio.

### 12.2 Ensayo de restauración (trimestral, en la rama `dev`)

```powershell
$env:NEON_DEV_URL = '[SECRETO]'
pg_restore --clean --if-exists --no-owner --no-privileges --dbname $env:NEON_DEV_URL "contact-<fecha>.dump"
psql $env:NEON_DEV_URL -c "select count(*) from contact_messages;"
```

Un backup no verificado no es un backup. Anotar el resultado en la checklist.

### 12.3 Calendario

| Cuándo | Acción |
|---|---|
| Día 1 de cada mes | `pg_dump` + cifrado + verificación de listado |
| Cada trimestre | restauración en la rama `dev` |
| Cada 90 días | borrado de backups antiguos |
| Antes de una migración | backup adicional |

---

## 13. Correo: SPF, DKIM y DMARC

### 13.1 Configuración (una vez)

1. En Resend: *Domains → Add domain* `[DOMINIO]`.
2. Resend entrega los registros DNS exactos. Publicarlos **tal cual** (no se inventan valores):

| Tipo | Nombre | Valor |
|---|---|---|
| TXT | `@` | `v=spf1 include:<SPF que entrega Resend> ~all` |
| TXT | `resend._domainkey` | `<clave pública DKIM que entrega Resend>` |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:dmarc@[DOMINIO]; pct=100; adkim=r; aspf=r` |

3. Esperar verificación en Resend (puede tardar hasta 72 h por DNS).
4. Añadir el remitente `[CONTACT_FROM_EMAIL]` como *verified sender*.

### 13.2 Verificación

```powershell
Resolve-DnsName -Type TXT [DOMINIO] | Where-Object { $_.Strings -match 'v=spf1' }
Resolve-DnsName -Type TXT resend._domainkey.[DOMINIO]
Resolve-DnsName -Type TXT _dmarc.[DOMINIO]
```

Prueba real: enviar el formulario con el email del autor y revisar en la cabecera del mensaje recibido que `Authentication-Results` muestre `spf=pass`, `dkim=pass` y `dmarc=pass`.

### 13.3 Endurecimiento progresivo de DMARC

| Semana | Política | Criterio para avanzar |
|---|---|---|
| 0–2 | `p=none` | reportes sin fallos sistemáticos |
| 3–6 | `p=quarantine` | no hay rebotes legítimos afectados |
| ≥ 4 meses estables | `p=reject` | opcional; sólo si el dominio no envía correo desde otras plataformas |

---

## 14. Monitor de uptime

Configuración mínima (Better Stack o UptimeRobot, capa gratuita):

| Monitor | URL | Intervalo | Condición de alerta |
|---|---|---|---|
| Sitio | `https://[DOMINIO]/` | 5 min | código ≠ 200 o sin palabra clave del HTML |
| API | `https://api.[DOMINIO]/api/health` | 5 min | código ≠ 200 o cuerpo sin `"db":"up"` |
| Certificado | `https://[DOMINIO]/` | diario | < 14 días para caducar |

- Alertas por email al buzón del autor (SMS opcional en el plan gratuito).
- **Probar la alerta** una vez: desactivar un monitor o apuntar a una ruta inexistente y confirmar que llega el correo.
- No se monitorea con datos personales ni con `POST` reales.

---

## 15. Retención, purga y derechos del titular

### 15.1 Purga automática

- Cron de Vercel: diario a las 04:00 UTC (la hora real puede variar hasta ~1 h).
- Borra: mensajes con `created_at < now() - interval '12 months'`, mensajes suprimidos > 30 días y buckets de throttle expirados.
- Evidencia: la respuesta del endpoint (`purgedMessages`, `purgedThrottle`, …) revisada semanalmente en la sesión del operador.

### 15.2 Purga manual (si el cron falla)

```powershell
psql $env:NEON_DIRECT_URL -f db/maintenance/purge.sql
psql $env:NEON_DIRECT_URL -c "select count(*) from contact_messages where created_at < now() - interval '12 months';"
# esperado: 0
```

### 15.3 Derechos del titular (acceso, corrección, supresión)

Procedimiento manual, sin panel (REQ-18 fuera de alcance):

1. El titular escribe al email público de `/privacidad`.
2. Localizar el mensaje: `select * from contact_messages where email = :email order by created_at desc;`
3. **Acceso**: responder con el contenido almacenado. **Corrección**: `update`. **Supresión**:

   ```sql
   update contact_messages set deleted_at = now(), status = 'archived' where id = :id;
   -- borrado inmediato, si el titular lo pide:
   delete from contact_messages where id = :id;
   ```

4. Registrar la solicitud en el buzón del autor (fuera de la base, para no crear un registro personal adicional).
5. Responder en el plazo legal aplicable; anotar fecha y resultado.

Detalle normativo: `02-modelo-datos.md` §9.2 (Ley 1581 de 2012, Decreto 1377 de 2013).

---

## 16. Verificación posterior y archivo de evidencia

| Evidencia | Formato | Dónde |
|---|---|---|
| `npm run ci` y `verify:build` del release | salida de consola | PR / checklist |
| Commit y versión publicada | hash + `version` | `05-checklist-release.md` |
| Salida de los smoke tests (códigos y cabeceras) | captura o log | `docs/qa/` |
| Hora de publicación y de purga de caché | texto | checklist |
| Rollback ensayado (duración) | texto | checklist |
| `pg_dump` del mes | nombre del archivo (nunca el contenido) | checklist |
| Alertas del monitor probadas | captura | checklist |

Regla: en la documentación y en los reportes **nunca** se pega contenido de mensajes, emails, IPs ni credenciales.

---

## 17. Runbook de incidentes

| Incidente | Primeros 2 minutos | Resolución |
|---|---|---|
| **Sitio 5xx/500 tras publicar** | ¿cambió `.htaccess`? restaurar el anterior desde el backup | rollback (§10.2); revisar sintaxis del bloque nuevo |
| **Todo 404** | verificar `DirectoryIndex` y que `index.html` existe en la raíz | corregir `.htaccess` o restaurar backup |
| **Soft 404** (200 en rutas inexistentes) | comprobar que no hay `RewriteRule . /index.html` | eliminar cualquier catch-all; rollback si vino de una release |
| **Sin estilos** | `curl.exe -sI https://[DOMINIO]/assets/<hash>.css` | si 404: faltó subir `assets/`; subir de nuevo |
| **Formulario bloqueado por CSP** | consola del navegador: qué directiva viola | corregir `connect-src`/`form-action` (¿dominio sin sustituir?) y republicar |
| **`/api/health` 503 con `db:down`** | panel de Neon: proyecto pausado, cuota, credenciales | reactivar/rotar credencial; redesplegar funciones |
| **`email: missing` en health** | faltan `RESEND_API_KEY`/`CONTACT_*` en Vercel | cargar variables y redesplegar |
| **Correo no llega, mensaje guardado** | `select id, notification_attempts, notification_error_code from contact_messages where notified_at is null;` | revisar Resend; el cron reintenta (máx. 5); avisar al titular sólo si el fallo persiste |
| **Spam sostenido (> 5/semana)** | revisar `contact_throttle` y origen | endurecer rate limit o evaluar Turnstile (ADR-006); nunca desactivar el honeypot |
| **Certificado caducado** | hPanel → SSL | forzar renovación; verificar `curl.exe -sI` |
| **DNS mal apuntado tras cambio** | `Resolve-DnsName [DOMINIO]` | corregir registro; recordar TTL y caché local |
| **`dist` publicado incompleto** | comparar número de HTML con el manifiesto | republicar (`§5`) desde el mismo artefacto |
| **Sitio indexado con `[PENDIENTE]`** | Search Console → retirar URLs | restaurar `noindex` (§9 inverso) y pedir retirada |
| **Fuga de `CRON_SECRET`** (cron invocado por terceros) | revisar logs de Vercel de `/api/cron/maintenance` y rotar el secreto | rotación inmediata (§18.1) |
| **Fuga de `IP_HASH_PEPPER`** (se pueden reconstruir buckets) | rotar el pepper | rotación inmediata (§18.2); efecto: se reinician los contadores de rate limit |
| **Fuga de `DATABASE_URL`/`RESEND_API_KEY`** | revocar en el proveedor y rotar | rotación inmediata (§18.3) y revisión de accesos |

Toda intervención se registra (hora, causa, acción, resultado) y se revisa en la siguiente retroalimentación del equipo.

---

## 18. Rotación de secretos (fuga o sospecha)

Se ejecuta **de inmediato** si un secreto aparece en un log, en una captura, en un chat, en un PR o en cualquier archivo versionado. La rotación es de minutos y no requiere republicar el frontend.

### 18.1 `CRON_SECRET`

1. Generar un valor nuevo de ≥ 32 bytes aleatorios (gestor de contraseñas o `openssl rand -base64 48`). **No** reutilizar el anterior.
2. Vercel → *Settings → Environment Variables → Production* → editar `CRON_SECRET`.
3. Redesplegar las funciones (`vercel deploy --prod`) para que la nueva variable esté activa. Una variable cambiada no afecta a un despliegue ya publicado.
4. Verificar:
   - `GET /api/cron/maintenance` **sin** cabecera → `401`.
   - `GET /api/cron/maintenance` con `Authorization: Bearer <nuevo>` → `200` con contadores.
   - `GET /api/health` → `200` con `db: up`.
5. Confirmar que el cron de Vercel sigue ejecutándose (Vercel inyecta el `Bearer` con la variable vigente): al día siguiente debe haber una ejecución registrada con `200`.
6. Anotar en el registro de incidentes: fecha, motivo, quién y ventana de exposición. **Nunca** pegar el valor.

### 18.2 `IP_HASH_PEPPER`

1. Generar el valor nuevo y actualizarlo en Vercel (Production).
2. Redesplegar las funciones.
3. Efecto esperado y aceptado: los buckets `ip:<hmac>` existentes quedan huérfanos y **el rate limit se reinicia** (ventana ≤ 1 h). No se borran filas: se purgan solas al expirar.
4. Verificar `POST /api/contact` desde el formulario (o `curl`) → `200`, y que el envío repetido rápido devuelve `429`.
5. Verificar `/api/health` → `200` con `db: up`.

### 18.3 Otros secretos

| Secreto | Proveedor | Rotación | Efecto |
|---|---|---|---|
| `DATABASE_URL` | Neon | nueva contraseña del rol y actualizar la cadena en Vercel | reconectar funciones; sin pérdida de datos |
| `RESEND_API_KEY` | Resend | revocar la clave y crear otra | los envíos usan la nueva; el cron reintenta los pendientes |
| `CONTACT_TO_EMAIL` | — (dato personal) | cambiar en Vercel | sólo cambia el destino de la notificación |

### 18.4 Higiene tras cualquier rotación

- Ejecutar el smoke mínimo: `/api/health` (`200`, `db: up`), `POST /api/contact` válido e inválido (`200` / `422`), `/` del sitio (`200`).
- Revisar que ningún secreto quedó en `.env` compartido, historial de Git, capturas o documentación (`git log -p` sobre los archivos tocados).
- Registrar el cierre del incidente en la checklist del release vigente.

---

## 19. Supuestos y pendientes de este documento

| ID | Supuesto / pendiente | Impacto |
|---|---|---|
| R-01 | Hostinger permite subir y extraer ZIP con archivos ocultos | si no, usar lftp/WinSCP (Opción B) |
| R-02 | El plan permite mantener `/releases/` fuera del web root | si no, guardar el backup comprimido en el equipo del autor (más lento de restaurar) |
| R-03 | El cron de Vercel Hobby se ejecuta una vez al día | la ventana de 24 h absorbe el retraso |
| R-04 | La política de privacidad publica su `version` (`YYYY-MM-DD`) | el smoke test del formulario necesita ese valor real |
| R-05 | Todavía no existen cuentas creadas (Vercel/Neon/Resend/DNS) | la checklist marca `[PENDIENTE]` hasta que existan |
| R-06 | El contenido definitivo (P-01/P-02) no está disponible | `STRICT_CONTENT=1` bloquea el release; el `noindex` permanece |
