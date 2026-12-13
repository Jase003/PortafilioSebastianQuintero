# 03 · Entornos

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.0 · **Fecha:** 2026-12-13
**Autor:** `devops` · **Estado:** listo para revisión

> Hay **cuatro entornos** y sólo uno es público permanente. No existe un "staging" contratado: en un proyecto de una persona con presupuesto 0 €, un segundo hosting duplicaría coste y mantenimiento sin añadir protección real. El staging es un **artefacto efímero** que se sirve en local y se destruye; lo que sí se paga (Hostinger + Vercel + Neon Free) se reserva a producción.

---

## 1. Modelo de entornos

| Entorno | Dónde vive | Frontend | API | Base de datos | Correo | Vida |
|---|---|---|---|---|---|---|
| **local** | equipo del autor | `npm run dev` (Vite, `http://localhost:5173`) | `vercel dev` (`http://localhost:3000`) | rama Neon `dev` o Postgres local | `EMAIL_DRIVER=log` (no envía) | permanente |
| **preview (CI)** | runner de GitHub | build efímero validado por `npm run ci` | no se ejecuta: pruebas con dobles | no se toca | deshabilitado | minutos |
| **staging (efímero)** | equipo del autor | `dist/` servido en `http://localhost:8080` | `vercel dev` o preview de Vercel | rama Neon `dev` | `EMAIL_DRIVER=log` | horas |
| **producción** | Hostinger + Vercel + Neon + Resend | `public_html/` | Vercel Functions | Neon `main` | Resend con dominio verificado | permanente |

**Staging opcional (sólo si el plan lo permite y el `lead` lo aprueba):** subdominio `staging.[DOMINIO]` apuntando a una carpeta `public_html_staging/`, protegido con `.htpasswd`, `noindex` siempre activo, y misma base `dev`. No se implementa por defecto: duplica el artefacto y no aporta si el sitio todavía no tiene usuarios.

---

## 2. Paridad entre entornos

| Elemento | Local | Staging | Producción | Diferencia aceptada |
|---|---|---|---|---|
| HTML generado | build SSG idéntico | build SSG idéntico | build SSG idéntico | — |
| Servidor | Vite (no aplica `.htaccess`) | `scripts/serve-dist.ts` (no aplica `.htaccess`) | Apache/LiteSpeed | **404 real y cabeceras sólo se validan en producción** |
| CORS | `localhost:5173` permitido | origen `dev` permitido | sólo `[DOMINIO]` y `www` | por diseño |
| Base de datos | rama `dev` | rama `dev` | rama `main` | datos distintos |
| Correo | log | log | Resend | por diseño |
| `STRICT_CONTENT` | `0` | `1` | `1` | el release debe fallar con contenido pendiente |
| `VITE_API_BASE_URL` | `http://localhost:3000` | `http://localhost:3000` o preview | `https://api.[DOMINIO]` | build específico por entorno |
| TLS | no | no | sí | HSTS sólo en producción |

**Consecuencia operativa:** la validación de `.htaccess` (404 real, HSTS, CSP, caché, compresión) **sólo es válida contra producción** o contra un Apache local. No se puede "probar en staging local" con un servidor de estáticos: se prueba con `curl.exe` tras publicar, y si falla se ejecuta rollback (`04-release.md` §10).

Quien quiera paridad real puede levantar Apache/PHP local, pero no es requisito: el smoke test de producción es rápido y el rollback está ensayado.

---

## 3. Entorno local

### 3.1 Preparación

Requisitos: Node 22 LTS (`node -v` → `v22.x`), npm 10+, Git. En Windows/PowerShell funciona sin dependencias nativas adicionales (`sharp` viene con binarios precompilados).

```powershell
git switch <rama-de-trabajo>     # sólo lead
npm ci
Copy-Item .env.example .env      # completar con valores locales
```

`.env` (no versionado) con, como mínimo:

```dotenv
VITE_SITE_URL=http://localhost:5173
VITE_API_BASE_URL=http://localhost:3000
VITE_APP_VERSION=0.1.0

DATABASE_URL=[SECRETO]           # rama Neon dev (pooled)
RESEND_API_KEY=[SECRETO]         # opcional en local
CONTACT_TO_EMAIL=[SECRETO]
CONTACT_FROM_EMAIL=contacto@[DOMINIO]
CONTACT_FROM_NAME=Portafolio Sebastián Quintero
IP_HASH_PEPPER=[SECRETO]
ALLOWED_ORIGINS=http://localhost:5173
CRON_SECRET=[SECRETO]
EMAIL_DRIVER=log
STRICT_CONTENT=0
APP_VERSION=0.1.0
```

### 3.2 Comandos

| Objetivo | Comando |
|---|---|
| Frontend con recarga en caliente | `npm run dev` |
| Frontend + funciones + env local | `npx vercel dev` (requiere `vercel login` una vez). **No** existe script npm `api:dev`: desfase reportado al `lead` |
| Verificación completa | `npm run ci` |
| Sólo pruebas | `npm run test` / `npm run test:watch` |
| Contenido | `npm run content:check` |
| Artefacto | `npm run build && npm run sitemap && npm run verify:build` |
| Servir el artefacto (404 real, sin SPA fallback) | `npm run serve:dist` (`PORT=4173` por defecto) |
| Smoke tests estáticos | `npm run smoke` (`BASE_URL` por defecto `http://localhost:4173`) |
| Migraciones / estado de la base | `npm run db:migrate` / `npm run db:status` (leen `DATABASE_URL`) |
| `.htaccess` del artefacto | automático en `npm run build` (`postbuild`): dominio + hashes CSP. No requiere ningún script extra |

### 3.3 Reglas del entorno local

1. `EMAIL_DRIVER=log`: **nunca** se envían correos reales desde local.
2. La base local/dev **no** contiene datos de producción (ver §7).
3. Nunca se ejecutan migraciones contra `main` desde local sin aprobación del `lead`.
4. El `.env` no se comparte ni se pega en documentos o chats.
5. Las pruebas del API usan dobles: no requieren base de datos.

---

## 4. Entorno preview (CI)

- Se ejecuta en cada `push` a `main` y en cada `pull_request`.
- Construye con `VITE_SITE_URL=https://example.com` y `VITE_API_BASE_URL=https://api.example.com`.
- Sube `dist/` como artefacto (7 días) para inspección.
- **No** publica nada ni toca base de datos, correo o DNS.
- Sus gates son el contrato de calidad: si está rojo, no hay release.

Detalle completo: `02-ci-cd.md`.

---

## 5. Entorno staging (efímero)

### 5.1 Cuándo usarlo

- Verificación de contenido y metadatos antes del release.
- Comprobación de que `STRICT_CONTENT=1` pasa.
- Pruebas de humo del formulario contra el API local.
- Revisión de accesibilidad/rendimiento por `qa` sin exponer nada público.

### 5.2 Cómo se levanta

```powershell
# 1. Build "de release" (idéntico al que se publicará)
$env:STRICT_CONTENT = '1'
$env:SITE_DOMAIN = '[DOMINIO]'          # si falta, postbuild usa el host de VITE_SITE_URL
$env:VITE_SITE_URL = 'https://[DOMINIO]'
$env:VITE_API_BASE_URL = 'https://api.[DOMINIO]'
npm run build          # incluye postbuild: dominio + hashes CSP + .htaccess + 404.html
npm run sitemap
npm run verify:build

# 2. Servir el artefacto tal cual (index.html por directorio, 404 real, sin SPA fallback)
$env:PORT = '8080'
npm run serve:dist

# 3. Smoke tests estáticos contra el artefacto servido (otra terminal)
$env:BASE_URL = 'http://localhost:8080'
npm run smoke
```

Notas:

- `npm run serve:dist` (`scripts/serve-dist.ts`) resuelve `/proyectos/` → `proyectos/index.html`, devuelve **404 con `dist/404.html`** en rutas inexistentes y sirve tipos MIME correctos. Es el sustituto local más fiel al hosting, pero **no** aplica `.htaccess`: cabeceras, HSTS, CSP, caché y compresión sólo se validan en producción.
- `npm run smoke` (`scripts/smoke.ts`) comprueba estados y contenido de las rutas publicadas más `sitemap.xml`, `robots.txt`, `og/default.png`, `theme-init.js` y una ruta inexistente (13 comprobaciones). Usa `redirect: 'manual'`, así que sirve para validar contenido, no redirecciones.
- **Los hashes CSP cambian en cada build.** El `.htaccess` del artefacto es de usar y tirar: no se copia entre builds ni se compara con el de otra ejecución. `postbuild` falla si queda el marcador de dominio.
- `npm run preview` (Vite) aplica *SPA fallback*: puede devolver 200 en rutas inexistentes. No usarlo para validar 404.
- Para el API: `npx vercel dev` en otra terminal y apuntar `VITE_API_BASE_URL=http://localhost:3000` (requiere recompilar). No hay script npm para esto (desfase reportado).
- Base de datos de pruebas: `npm run db:status` y `npm run db:migrate` contra la rama `dev` (`DATABASE_URL` en la sesión).

### 5.3 Cómo se destruye

```powershell
Remove-Item -Recurse -Force dist
```

No hay nada que apagar: no existe hosting de staging.

---

## 6. Entorno de producción

| Componente | Ubicación | Cambios se aplican con |
|---|---|---|
| Frontend | Hostinger `public_html/` | publicar `dist/` (`04-release.md` §5) |
| API | Vercel Functions | `vercel deploy` del `lead` (`04-release.md` §7) |
| Base de datos | Neon rama `main` | migraciones aprobadas (`04-release.md` §11) |
| Correo | Resend | panel + DNS |
| Dominio/TLS | hPanel + DNS | panel |

Prohibiciones explícitas en producción:

1. Editar archivos en `public_html/` a mano (se pierden en la siguiente release y rompen la paridad con el repositorio).
2. `EMAIL_DRIVER=log` (dejaría el formulario sin notificación silenciosamente).
3. Ejecutar `db:migrate` sin aprobación y sin backup previo.
4. Cambiar `ALLOWED_ORIGINS` sin repetir el smoke test de CORS.
5. Publicar sin haber ejecutado el `verify:build` del mismo artefacto.
6. Retirar el `noindex` provisional antes de tener contenido definitivo.

---

## 7. Datos por entorno

| Entorno | Origen de los datos | Contiene PII real | Retención |
|---|---|---|---|
| local | datos sintéticos generados por el desarrollador | no | efímera |
| staging (rama `dev`) | datos sintéticos + los que genere la prueba | no (o propios) | borrar al terminar |
| producción (rama `main`) | envíos reales del formulario | **sí** | 12 meses + purga diaria |

Reglas:

- **Nunca** se copia `main` a `dev` sin anonimizar: los mensajes contienen nombre, email y texto libre.
- Las pruebas de humo del formulario usan el email del propio autor y un asunto identificable (`Prueba de release <fecha>`), y se borran al terminar (SQL en `04-release.md` §8.5).
- Los backups (`pg_dump`) se cifran y se borran a los 90 días (`02-modelo-datos.md` §9).

---

## 8. Promoción entre entornos

```text
local (npm run dev)
   │  npm run ci en verde
   ▼
preview CI (artefacto verificado)
   │  revisión de qa/revisor
   ▼
staging efímero (dist + STRICT_CONTENT=1 + smoke del API local)
   │  checklist de release completa
   ▼
producción (publicar dist + vercel deploy + smoke tests reales)
```

| Paso | Evidencia que se archiva |
|---|---|
| Local → CI | ejecución verde enlazada en el PR |
| CI → staging | `dist/` con `verify:build` en verde y 0 `[PENDIENTE]` |
| Staging → producción | checklist firmada + salida de los smoke tests |
| Post-release | cabeceras y códigos de estado capturados |

No se promociona "código": se promociona **el mismo `dist/`** que se verificó. El API se promociona por separado, y sólo si cambió `api/**`, `shared/**`, `db/**` o `vercel.json`.

---

## 9. Accesos por rol

| Recurso | Autor | `devops` | `lead` | Otros agentes |
|---|---|---|---|---|
| Repositorio | escritura | lectura (sólo Git de lectura) | escritura + commits | según rol |
| Hostinger (hPanel) | sí | no (documenta) | no | no |
| Vercel | sí | no (documenta) | no | no |
| Neon | sí | no (documenta) | no | no |
| Resend | sí | no | no | no |
| DNS | sí | no | no | no |

Ningún agente recibe credenciales. `devops` prepara comandos y verifica documentación; la ejecución en paneles es del autor, coordinada por el `lead`.

---

## 10. Configuración por entorno (resumen)

| Variable | local | preview CI | staging | producción |
|---|---|---|---|---|
| `VITE_SITE_URL` | `http://localhost:5173` | `https://example.com` | `https://[DOMINIO]` | `https://[DOMINIO]` |
| `VITE_API_BASE_URL` | `http://localhost:3000` | `https://api.example.com` | `https://api.[DOMINIO]` (o localhost) | `https://api.[DOMINIO]` |
| `VITE_APP_VERSION` | versión local | `0.0.0-ci` | versión del release | versión del release |
| `STRICT_CONTENT` | `0` | `0` | `1` | `1` (en el build) |
| `EMAIL_DRIVER` | `log` | — | `log` | `resend` |
| `ALLOWED_ORIGINS` | `http://localhost:5173` | — | `https://[DOMINIO]` | `https://[DOMINIO],https://www.[DOMINIO]` |
| `SITE_DOMAIN` (script) | `[DOMINIO]` | no aplica | `[DOMINIO]` | `[DOMINIO]` |

Los valores reales viven en el panel de cada proveedor y en la sesión del operador; el repositorio sólo contiene nombres y marcadores.

---

## 11. Supuestos de este documento

| ID | Supuesto | Impacto si es falso |
|---|---|---|
| E-01 | No hay presupuesto para un hosting de staging | se trabaja con staging efímero; el 404/cabeceras se validan en producción |
| E-02 | El autor es el único operador | no hay que repartir permisos ni auditoría multiusuario |
| E-03 | Hostinger permite `python`/`node` en el equipo del autor para servir `dist/` localmente | usar cualquier servidor estático con `index.html` por directorio |
| E-04 | Neon Free permite dos ramas (`main`, `dev`) | usar un esquema `dev` separado en la misma rama (peor aislamiento, mismo efecto) |
