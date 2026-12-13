# 05 · Checklist de release

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.0 · **Fecha:** 2026-12-13
**Autor:** `devops` · **Uso:** se copia por release, se marca en orden y se archiva con la evidencia. Un ítem sin marcar bloquea la publicación.

**Estado del release:** `[PENDIENTE]` · **Versión:** `[PENDIENTE]` · **Commit:** `[PENDIENTE]` · **Fecha/hora:** `[PENDIENTE]`
**Ejecutado por:** `[PENDIENTE]` · **Rollback ensayado:** `[PENDIENTE]`

---

## 1. Estado actual del repositorio (2026-12-13)

Resumen honesto de qué está listo y qué no. **Nada se ha desplegado.**

| Área | Estado | Detalle |
|---|---|---|
| `.htaccess` de producción | ✅ escrito | `deploy/.htaccess`; requiere resolución del dominio en build |
| Copia del `.htaccess` al artefacto | ✅ resuelto | `postbuild` (`scripts/postbuild.ts`) lo copia y genera `404.html`; `scripts/release-htaccess.mjs` resuelve además el dominio de la CSP |
| `scripts/serve-dist.ts` y `scripts/smoke.ts` | ✅ disponibles | smoke de contenido y 404 local/producción |
| Workflow de CI | ✅ escrito | `.github/workflows/ci.yml` (Node 22, cache npm, concurrency, sin deploy) |
| `vercel.json` | ✅ escrito | funciones Node 22, `maxDuration` 10, cron diario, cabeceras del API |
| Documentación operativa | ✅ escrita | `01`–`05` en `docs/devops/` |
| Código de aplicación (`src/`, `api/`, `scripts/*.ts`) | ⛔ no existe todavía | H1–H7 en curso por `frontend`/`backend` |
| `scripts/verify-build.ts` / `validate-content.ts` | ⛔ no existen | gates 6.3 sin implementar |
| Contenido definitivo (P-01, P-02) | ⛔ pendiente | hay `[PENDIENTE]` ⇒ `STRICT_CONTENT=1` falla ⇒ no se publica indexado |
| Cuentas Vercel / Neon / Resend | ⛔ no creadas | dominio y hosting sí están contratados por el autor |
| DNS (`api.`, SPF, DKIM, DMARC) | ⛔ no configurado | valores los entrega cada proveedor |
| Monitor de uptime | ⛔ no configurado | requiere URL pública |
| Backups de Neon | ⛔ no iniciados | primer `pg_dump` tras crear la base |
| Rollback ensayado | ⛔ no ensayado | requiere una primera publicación |
| `beasties` (critical CSS inline) vs CSP `style-src 'self'` | 🟨 riesgo latente, no bloqueante hoy | `vite.config.ts` mantiene `ssgOptions.beastiesOptions: { preload: 'media' }`. Verificado en el artefacto actual: el CSS se sirve como archivo externo y **no** hay `<style>` ni `onload=` en el HTML, así que la CSP estricta se cumple. Como la opción sigue activa, se recomienda retirarla (propiedad de `frontend`) y comprobar el HTML en cada release (paso 6 de `04-release.md` §3). |
| Fuentes: precarga de todos los subsets | 🟨 observación para `frontend` | El HTML actual precarga varios `woff2` (`cyrillic`, `greek`, `latin-ext`…) desde `@fontsource-variable/inter`; el presupuesto exige **un** archivo latino ≤ 60 KB. Revisar en H8 (peso del inicio). |

**Conclusión:** la infraestructura y el pipeline están preparados y verificados en sintaxis, pero **el release público está bloqueado por contenido y por cuentas**. Se puede publicar una versión provisional con `noindex` (bloque 9) en cuanto H0–H1 generen artefacto.

---

## 2. Cómo usar esta checklist

- `- [x]` hecho y comprobado · `- [ ]` pendiente · `- [~]` en curso · `- [n/a]` no aplica (justificar).
- Cada ítem marcado debe tener evidencia: comando ejecutado, salida, captura o enlace.
- Si un ítem de las secciones **C, D, E** falla, no se publica. Si falla algo posterior al despliegue, se evalúa rollback (`04-release.md` §10).

---

## 3. A · Repositorio y pipeline

- [ ] Rama dedicada (`feat/`, `fix/`, `docs/`, `chore/`); nunca `main`/`master`.
- [ ] `git status` limpio; el release corresponde a un commit identificado.
- [ ] `package.json` → `version` actualizada.
- [ ] `node -v` → `v22.x`; `npm ci` sin errores ni cambios de lockfile.
- [ ] `npm run typecheck` en verde.
- [ ] `npm run lint` en verde.
- [ ] `npm run content:check` en verde con `STRICT_CONTENT=1`.
- [ ] `npm run test` en verde.
- [ ] `npm run build` en verde (`dist/` generado).
- [ ] `npm run sitemap` en verde.
- [ ] `npm run verify:build` en verde.
- [ ] CI (`quality`) en verde en el mismo commit.
- [ ] Job `audit` revisado (vulnerabilidades evaluadas; sin altas explotables en runtime).
- [ ] Sin secretos comiteados (`git log -p` revisado en los archivos tocados).

## 4. B · Contenido

- [ ] Sin `[PENDIENTE]` en `dist/` (verificado con `Select-String`).
- [ ] 7 rutas públicas con `title` ≤ 60 y `description` ≤ 160, únicos.
- [ ] Canonical absoluto con barra final en todas las rutas.
- [ ] OG 1200×630 por ruta; `og:locale = es_CO`; `twitter:card`.
- [ ] JSON-LD `Person` en el inicio.
- [ ] `sitemap.xml` sin `404` ni `contacto/gracias/`; `robots.txt` referencia el sitemap.
- [ ] `noindex` sólo donde corresponde (gracias); decisión documentada sobre el `noindex` global (§9 de `04-release.md`).
- [ ] CV con nombre de archivo legible y URL estable.
- [ ] Política de privacidad con `version` (`YYYY-MM-DD`) publicada y coherente con el formulario.

## 5. C · Artefacto

- [ ] `dist/404.html` existe y contiene el contenido de error (sin datos sensibles).
- [ ] Un `index.html` por ruta del manifiesto, ninguno extra.
- [ ] `dist/.htaccess` presente, con dominio resuelto (`Select-String '\[DOMINIO\]'` → sin resultados).
- [ ] `dist/.htaccess` contiene `DirectoryIndex index.html`, `Options -MultiViews`, `ErrorDocument 404`, HSTS, CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- [ ] Ningún HTML/JS con patrones de secreto (`postgres://`, `sk_`, `re_`, `DATABASE_URL`).
- [ ] Peso del inicio ≤ 600 KB; JS inicial ≤ 95 KB gzip; CSS ≤ 20 KB gzip; fuentes ≤ 60 KB.
- [ ] Sólo se precargan fuentes del subset latino (una familia, woff2).
- [ ] Artefacto comprimido y guardado como `release-<YYYYMMDD-HHMM>.zip`.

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
- [ ] Consola del navegador sin violaciones de CSP en las 7 rutas y en ambos temas.
- [ ] Comprobación de que no existe catch-all a `index.html` en el `.htaccess`.
- [ ] Compresión activa (gzip/br) o limitación documentada.

## 8. F · API en Vercel

- [ ] `api/` y `shared/` desplegados desde el mismo commit.
- [ ] Node.js 22.x configurado en el proyecto.
- [ ] Variables de entorno completas (9) en Production.
- [ ] `CRON_SECRET` presente; cron de Vercel programado a las 04:00 UTC.
- [ ] `GET /api/health` → 200 con `db:up` y `email:configured`.
- [ ] Preflight `OPTIONS /api/contact` desde el origen del sitio → 204 con `Access-Control-Allow-Origin` y `Vary: Origin`.
- [ ] `OPTIONS` desde un origen ajeno → 403.
- [ ] `GET /api/cron/maintenance` sin token → 401; con token → 200 y contadores.
- [ ] `405` con cabecera `Allow` en verbo no soportado; `404` en ruta desconocida.
- [ ] `Cache-Control: no-store` y `X-Request-Id` en todas las respuestas.
- [ ] Logs revisados: sin nombre, email, mensaje, IP ni user-agent.
- [ ] Rotación de secretos documentada y probada al menos una vez.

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
