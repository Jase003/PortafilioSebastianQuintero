# 05 · Checklist de release

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.0 · **Fecha:** 2026-12-13
**Autor:** `devops` · **Uso:** se copia por release, se marca en orden y se archiva con la evidencia. Un ítem sin marcar bloquea la publicación.

**Estado del release:** `[PENDIENTE]` · **Versión:** `[PENDIENTE]` · **Commit:** `[PENDIENTE]` · **Fecha/hora:** `[PENDIENTE]`
**Ejecutado por:** `[PENDIENTE]` · **Rollback ensayado:** `[PENDIENTE]`

---

## 1. Estado actual del repositorio (revisado 2026-12-13, segunda ronda)

Resumen honesto de qué está listo y qué no. **Nada se ha desplegado.** Lo marcado como ✅ en esta tabla lo verifiqué ejecutando los comandos en esta revisión; lo que dice "reportado" no lo reproduje y por eso no se marca en las secciones siguientes.

| Área | Estado | Evidencia / detalle |
|---|---|---|
| Código de aplicación (`src/`, `api/`, `shared/`) | ✅ implementado | `npm run ci` completo en verde (reportado por `lead`); **235 tests / 19 archivos** ejecutados aquí |
| Validación de contenido | ✅ existe | `npm run content:check` → `OK — 2 proyectos, 4 servicios, 6 rutas` |
| Gates del artefacto (`scripts/verify-build.ts`) | ✅ ampliado | un único `<title>` y una única meta description, `lang="es-CO"`, canonical, OG, JSON-LD `Person`, sitemap, 404, `.htaccess` con `ErrorDocument`, CSP/HSTS/nosniff y **cobertura de los hashes SHA-256 de los scripts inline**; `verify:build OK — 9 páginas` |
| SSG | ✅ 9 páginas + `404.html` | 10 archivos HTML en `dist/` |
| `postbuild` | ✅ resuelve dominio y CSP | resuelve `[DOMINIO]` desde `SITE_DOMAIN` o `VITE_SITE_URL`, inyecta los hashes SHA-256 en `script-src`, copia `.htaccess`, genera `404.html` y elimina `/404/` |
| Hashes CSP | ✅ por build, no versionados | hashes SHA-256 por script inline en el `.htaccess` del artefacto (**3** en el build revisado); `deploy/.htaccess` mantiene `script-src 'self'` como plantilla |
| `beasties` (critical CSS inline) | ✅ desactivado | el HTML generado no contiene `<style>`: `style-src 'self'` se cumple |
| Fuentes | ✅ subset latin único | 1 `preload` de `woff2` por página (48 KB según `lead`) |
| JS inicial por ruta | ✅ medido | **≈105,5 KB gzip** ≤ 110 KB (ADR-015): `vendor-react` 95,5 + `app` 10,0; `ContactPage` 5,4; resto ≤ 1,3 |
| Smoke local del artefacto | ✅ | `npm run smoke` → **13 comprobaciones OK**, incluido 404 real (`scripts/serve-dist.ts` + `scripts/smoke.ts`) |
| Lighthouse (navegador real) | ✅ reportado | 1,00 en accesibilidad, buenas prácticas y SEO en las 9 rutas (no reproducido en esta revisión) |
| Workflow de CI | ✅ escrito | `.github/workflows/ci.yml` (Node 22, cache npm, concurrency, sin deploy) |
| `vercel.json` | ✅ escrito | `maxDuration` 10, cron diario, cabeceras del API |
| `npm run db:migrate` / `db:status` | ✅ disponibles | `scripts/migrate.ts` (usa `DATABASE_URL`, no imprime la cadena) |
| `APP_VERSION` | ✅ documentada | en `.env.example` y publicada en `/api/health` (`0.0.0` si falta) |
| **Contenido definitivo (P-01, P-02)** | ⛔ pendiente | **34 `[PENDIENTE]`** en 4 HTML (`index`, `proyectos`, los 2 casos) ⇒ con `STRICT_CONTENT=1` el build falla ⇒ no se publica indexado |
| Cuentas Vercel / Neon / Resend | ⛔ no creadas | dominio y hosting sí están contratados por el autor |
| DNS (`api.`, SPF, DKIM, DMARC) | ⛔ no configurado | los valores exactos los entrega cada proveedor |
| Monitor de uptime | ⛔ no configurado | requiere URL pública |
| Backups de Neon | ⛔ no iniciados | primer `pg_dump` tras crear la base |
| Rollback ensayado | ⛔ no ensayado | requiere una primera publicación |
| `scripts/release-htaccess.mjs` | ⚠️ **obsoleto, no ejecutar** | sobrescribe `dist/.htaccess` con la copia de `deploy/.htaccess` **sin hashes CSP y con `[DOMINIO]`**: anularía lo que hace `postbuild`. Debe eliminarlo su propietario (`lead`/`frontend`); reportado como desfase |

**Conclusión:** el pipeline local y el artefacto están listos y verificados. **El release público está bloqueado sólo por contenido y por cuentas/DNS.** Se puede publicar en cuanto exista contenido definitivo (o aceptando `STRICT_CONTENT=0` + `noindex` provisional) y las cuentas estén creadas.

---

## 2. Cómo usar esta checklist

- `- [x]` hecho y comprobado · `- [ ]` pendiente · `- [~]` en curso · `- [n/a]` no aplica (justificar).
- Cada ítem marcado debe tener evidencia: comando ejecutado, salida, captura o enlace.
- Si un ítem de las secciones **C, D, E** falla, no se publica. Si falla algo posterior al despliegue, se evalúa rollback (`04-release.md` §10).

---

## 3. A · Repositorio y pipeline

- [x] Rama dedicada (`feat/portfolio-mvp`, no `main`/`master`).
- [ ] `git status` limpio y commit de release identificado (hoy hay `docs/qa/` y `resumen.md` sin comitear).
- [ ] `package.json` → `version` actualizada para el release (`0.1.0` es la de desarrollo).
- [x] Node compatible: `engines.node >= 22.11`; CI fija `22.x` (el equipo local usa 24.x, que cumple).
- [x] `npm run typecheck` en verde.
- [x] `npm run lint` en verde.
- [ ] `npm run content:check` con `STRICT_CONTENT=1` — **falla hoy** por los 34 `[PENDIENTE]` (pasa con `0`).
- [x] `npm run test` en verde (235 tests, 19 archivos).
- [x] `npm run build` en verde (`dist/` con 9 páginas + `404.html`; `postbuild` informa dominio y nº de hashes).
- [x] `npm run sitemap` en verde (8 URLs).
- [x] `npm run verify:build` en verde (9 páginas, hashes CSP cubiertos).
- [ ] CI (`quality`) en verde **en el commit exacto del release** (reportado verde; debe confirmarse sobre ese commit).
- [ ] Job `audit` revisado (vulnerabilidades evaluadas; sin altas explotables en runtime).
- [ ] Sin secretos comiteados (`git log -p` revisado en los archivos tocados).

> Evidencia verificada en esta revisión (2026-12-13, rama `feat/portfolio-mvp`): `content:check OK — 2 proyectos, 4 servicios, 6 rutas`; `Test Files 19 passed / Tests 235 passed`; `npm run build` + `postbuild` (dominio `example.com`, 3 hashes CSP, `version.json` 0.1.0); `npm run sitemap` (8 URLs); `npm run verify:build OK — 9 páginas`; JS inicial **105,6 KB gzip** (`vendor-react` 95,5 + `app` 10,0).
>
> El **número de hashes CSP cambia con el contenido** (10 en una revisión anterior, 3 tras los últimos cambios en `Seo.tsx`): no es un valor fijo ni se versiona; lo que importa es que `verify:build` compruebe la cobertura. El smoke de 13 comprobaciones se verificó en la revisión previa: repetirlo tras los cambios de contenido.

## 4. B · Contenido

- [ ] Sin `[PENDIENTE]` en `dist/` — **hoy hay 34** en `index.html`, `proyectos/index.html` y los 2 casos de estudio.
- [x] Cada página tiene **un solo** `<title>` (≤ 60) y **una sola** meta description (40–160), comprobado por `verify:build`.
- [x] `lang="es-CO"` y canonical absoluto en las 9 páginas (`verify:build`).
- [ ] OG 1200×630 real por ruta: `verify:build` exige presencia de `og:image`, pero **las dimensiones y el peso se validan a mano**.
- [x] JSON-LD `@type: Person` en el inicio (`verify:build`).
- [x] `sitemap.xml` sin `404` ni `contacto/gracias/` (8 URLs) y `robots.txt` referencia el sitemap y excluye `/contacto/gracias/` y `/cv/`.
- [ ] `noindex` sólo donde corresponde: hoy el **`noindex` global provisional (bloque 9)** sigue activo junto al `noindex` de la página de gracias. Mantener hasta contenido definitivo (`04-release.md` §9).
- [ ] CV con nombre de archivo legible y URL estable.
- [ ] Política de privacidad con `version` (`YYYY-MM-DD`) publicada y coherente con el formulario.

## 5. C · Artefacto

- [x] `dist/404.html` existe y contiene el contenido de error (sin datos sensibles).
- [x] Un `index.html` por ruta del manifiesto, ninguno extra (9 páginas + `404.html`).
- [x] `dist/.htaccess` presente, con dominio resuelto (`[DOMINIO]` → 0 ocurrencias).
- [x] `dist/.htaccess` contiene `DirectoryIndex index.html`, `Options -MultiViews`, `ErrorDocument 404`, HSTS, CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- [x] `script-src` incluye los hashes SHA-256 de los scripts inline **del build actual** y **no** contiene `unsafe-inline` (3 hashes en el artefacto revisado; cobertura comprobada por `verify:build`).
- [x] Ningún `<style>` inline en el HTML (CSS externo único).
- [x] Ningún HTML/JS con patrones de secreto (`postgres://`, `sk_`, `re_`, `DATABASE_URL`) — `verify:build` en verde.
- [x] **JS inicial medido ≤ 110 KB gzip** por ruta (presupuesto ADR-015): hoy **≈105,5 KB** (`vendor-react` 95,5 + `app` 10,0; 105,4–105,6 según nivel de gzip), 4,5 KB de margen. No existe gate automático en CI: se mide en cada release con el comando de abajo y se anota.
- [ ] Peso total del inicio ≤ 600 KB y CSS ≤ 20 KB gzip (presupuestos sin cambios; medir en el navegador y anotar cifras). Lighthouse 1,00 está reportado, no reproducido aquí.
- [x] Sólo se precarga una fuente `woff2` del subset latino (48 KB).
- [x] `dist/version.json` existe y su `version` coincide con `VITE_APP_VERSION` (o `package.json`): hoy `0.1.0`.
- [ ] Artefacto comprimido y guardado como `release-<YYYYMMDD-HHMM>.zip`.

**Medición del JS inicial** (manual, no hay gate de CI para esto). Suma los `.js` que el inicio carga en su primera visita (los referenciados en `dist/index.html`), con gzip real:

```powershell
node -e "const fs=require('fs'),z=require('zlib');const html=fs.readFileSync('dist/index.html','utf8');const files=[...new Set([...html.matchAll(/\/assets\/([\w.-]+\.js)/g)].map(m=>'dist/assets/'+m[1]))];let total=0;for(const f of files){const g=z.gzipSync(fs.readFileSync(f)).length;total+=g;console.log((g/1024).toFixed(1).padStart(6),'KB gz',f)}console.log('TOTAL inicial:',(total/1024).toFixed(1),'KB gzip')"
```

- Referencia vigente: **110 KB gzip por ruta** (ADR-015, `docs/architecture/01-stack.md` §10.1.1). Medición del 2026-12-13: **105,5 KB** en el inicio (el comando, con el nivel de gzip por defecto de `zlib`, imprime `105.6`; con nivel 9, `105.4`).
- Comparar con la medición de la release anterior; si se acerca a 110 KB, la siguiente dependencia de runtime exige decisión del `arquitecto`.
- Alternativa aproximada en PowerShell: `Get-ChildItem dist/assets -Filter *.js | Measure-Object Length -Sum` (peso **sin comprimir**; no sirve para el presupuesto).

## 6. D · Hosting, DNS y TLS

- [ ] Backup completo de `public_html` creado en `/releases/backup-<YYYYMMDD-HHMM>.zip` (incluye `.htaccess`).
- [ ] Dos releases anteriores conservadas como máximo.
- [ ] `[DOMINIO]` responde 200 con el artefacto nuevo.
- [ ] `www.[DOMINIO]` → 301 a `[DOMINIO]`.
- [ ] `http://` → 301 a `https://`.
- [ ] `/ruta-que-no-existe` → 301 a barra final y **404** final con HTML del sitio.
- [ ] `/proyectos` → 301 a `/proyectos/`.
- [ ] TLS válido (caducidad > 14 días) en `[DOMINIO]` y `api.[DOMINIO]`.
- [ ] Caché de LiteSpeed purgada (y Cloudflare si aplica).
- [ ] `robots.txt` y `sitemap.xml` accesibles (200).

## 7. E · Seguridad y cabeceras

> Estos ítems se validan **contra producción** (respuesta HTTP real). Su equivalente en el artefacto (`dist/.htaccess`) está verificado en §5 C; aquí se confirma que el hosting los emite de verdad.

- [ ] HSTS presente (`max-age=31536000`, sin `preload`).
- [ ] CSP presente, **sin** `unsafe-inline` ni `unsafe-eval`.
- [ ] `style-src 'self'` no rompe la página (sin `<style>` inline en el HTML servido).
- [ ] HTML sin atributos de evento inline (`onload=`, `onclick=`) ni `javascript:`.
- [ ] JSON-LD presente y funcionando bajo la CSP (es un bloque de datos, no ejecutable).
- [ ] `connect-src` y `form-action` incluyen `'self'` y `https://api.[DOMINIO]`.
- [ ] `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY`.
- [ ] `/assets/<hash>.js` → `cache-control: public, max-age=31536000, immutable`.
- [ ] HTML → `cache-control: max-age=0, must-revalidate`.
- [ ] `/cv/<archivo>.pdf` → `X-Robots-Tag: noindex`.
- [ ] `.htaccess`, `.env`, `.git` inaccesibles (404/403).
- [ ] Consola del navegador sin violaciones de CSP en las 9 páginas y en ambos temas.
- [ ] Comprobación de que no existe catch-all a `index.html` en el `.htaccess`.
- [ ] Compresión activa (gzip/br) o limitación documentada.

## 8. F · API en Vercel

- [ ] `api/` y `shared/` desplegados desde el mismo commit.
- [ ] Node.js 22.x configurado en el proyecto.
- [ ] Variables de entorno completas (**10 obligatorias**, ver `api/README.md`): `DATABASE_URL`, `IP_HASH_PEPPER`, `ALLOWED_ORIGINS`, `CRON_SECRET`, `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_FROM_NAME`, `CONTACT_TO_EMAIL`, `EMAIL_DRIVER=resend`, `APP_VERSION`. Opcional: `POLICY_VERSION` (si se define, debe coincidir con el del formulario).
- [ ] `APP_VERSION` coincide con la versión publicada y con lo que muestra `/api/health`.
- [ ] `CRON_SECRET` presente; cron de Vercel programado a las 04:00 UTC.
- [ ] `GET /api/health` → **200** con `db: up` y `email: configured` (verificado para este release, no sólo existente).
- [ ] Preflight `OPTIONS /api/contact` desde el origen del sitio → 204 con `Access-Control-Allow-Origin` y `Vary: Origin`.
- [ ] `OPTIONS` desde un origen ajeno → 403.
- [ ] `GET /api/cron/maintenance` sin token → 401; con token → 200 y contadores.
- [ ] `405` con cabecera `Allow` en verbo no soportado; `404` en ruta desconocida.
- [ ] `Cache-Control: no-store` y `X-Request-Id` en todas las respuestas.
- [ ] Logs revisados: sin nombre, email, mensaje, IP ni user-agent.
- [ ] Rotación de `CRON_SECRET` y `IP_HASH_PEPPER` probada al menos una vez (`04-release.md` §18).

## 9. G · Base de datos (Neon)

- [ ] Rama `main` con migraciones aplicadas (`npm run db:status` sin pendientes).
- [ ] Usuario del API con permisos mínimos (sin `CREATE`/`DROP` en producción).
- [ ] `pg_dump` inicial ejecutado, cifrado y verificado (`pg_restore --list`).
- [ ] Restauración ensayada en la rama `dev`.
- [ ] Política de borrado de backups: 90 días.
- [ ] Sin acceso público a Postgres.
- [ ] Purga diaria verificada (`contact_throttle` vacío tras 24 h; candidatos a purga = 0).

## 10. H · Correo (Resend)

- [ ] Dominio verificado en Resend.
- [ ] SPF publicado (valor del panel, sin inventar).
- [ ] DKIM publicado (`resend._domainkey`).
- [ ] DMARC publicado en `p=none` con `rua`.
- [ ] Envío de prueba recibido con `spf=pass`, `dkim=pass`, `dmarc=pass`.
- [ ] `replyTo` apunta al email del visitante.
- [ ] Prueba de fallo del correo: el mensaje se guarda y `notified_at` queda `NULL`; el cron reintenta.

## 11. I · Observabilidad

- [ ] Monitor de `https://[DOMINIO]/` activo (5 min).
- [ ] Monitor de `https://api.[DOMINIO]/api/health` activo con keyword `"db":"up"`.
- [ ] Alerta probada (llega el correo).
- [ ] Monitor de caducidad de certificado activo.
- [ ] Consumo revisado: invocaciones, correos, tamaño de BD.

## 12. J · Publicación, smoke tests y rollback

- [ ] `.htaccess` subido en último lugar.
- [ ] `BASE_URL=https://[DOMINIO] npm run smoke` en verde (13 comprobaciones de contenido y 404 real) — ya verificado en local contra `dist/`.
- [ ] Smoke tests de `04-release.md` §8 ejecutados y en verde (sitio, API, formulario).
- [ ] Formulario probado en ventana privada: confirmación anunciada + fila en BD + correo recibido.
- [ ] Formulario probado sin JavaScript: `303` a `/contacto/gracias/`.
- [ ] Doble envío con la misma `Idempotency-Key` → `duplicate: true`, sin fila nueva.
- [ ] Datos de prueba eliminados de la base.
- [ ] Rollback ensayado y cronometrado (≤ 5 min) con evidencia.
- [ ] Hora de publicación, de purga de caché y de verificación anotadas.

## 13. K · Legal y privacidad

- [ ] Política de privacidad publicada con responsable, finalidad, datos, plazo (12 meses), base legal, derechos y fecha.
- [ ] Consentimiento versionado enviado en el formulario (`policyVersion`).
- [ ] Canal de derechos del titular indicado en `/privacidad`.
- [ ] Procedimiento de supresión documentado y probado con un registro de prueba.
- [ ] Sin rastreadores, analítica ni cookies de terceros.

## 14. L · Verificación posterior (24–72 h)

- [ ] Sin errores `5xx` en los logs del API.
- [ ] `notified_at IS NULL` = 0 (o justificado).
- [ ] Monitor sin caídas no explicadas.
- [ ] Rendimiento observado dentro de presupuesto (LCP < 2,5 s móvil).
- [ ] Search Console / indexación según la decisión de `noindex`.
- [ ] Incidencias registradas y trasladadas al equipo.

---

## 15. Firma del release

| Campo | Valor |
|---|---|
| Versión publicada | `[PENDIENTE]` |
| Commit | `[PENDIENTE]` |
| Fecha y hora (local / UTC) | `[PENDIENTE]` |
| Ejecutado por | `[PENDIENTE]` |
| Verificado por (`qa`) | `[PENDIENTE]` |
| Aprobado por (`lead`) | `[PENDIENTE]` |
| Duración del rollback ensayado | `[PENDIENTE]` |
| Observaciones | `[PENDIENTE]` |

**Confirmación:** no se ejecutó ningún despliegue real durante la preparación de este documento; la publicación la autoriza y ejecuta el `lead` con el autor.
