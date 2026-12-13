# 02 · CI/CD

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.0 · **Fecha:** 2026-12-13
**Autor:** `devops` · **Estado:** listo para revisión
**Base:** `docs/architecture/01-stack.md` §6 y §8, `05-plan-implementacion.md` H0/H5/H8/H9, `AGENTS.md` (permisos Git).

> Este documento describe **lo que el pipeline hace hoy** (verificar), **lo que deliberadamente no hace** (desplegar) y cómo se ejecuta el release sin automatizar el push a producción. Nada de aquí publica en Hostinger ni en Vercel.

---

## 1. Principios

1. **Construir una vez, promover el mismo artefacto.** El `dist/` que valida CI es el mismo que se publica; no se recompila en el paso de release.
2. **CI verifica, el humano publica.** El pipeline no tiene credenciales de FTP ni de Vercel (`AGENTS.md`, regla 15; aprobación explícita para push/deploy).
3. **Fallar rápido y en orden**: tipos → lint → contenido → pruebas → build → artefacto.
4. **Reproducible**: `npm ci` contra el lockfile, Node 22, sin pasos que dependan de la máquina del autor.
5. **Permisos mínimos**: token de GitHub en sólo lectura; acciones de terceros fijadas por SHA; ningún secreto en el workflow.

---

## 2. Disparadores

| Evento | Rama | Effect |
|---|---|---|
| `push` | `main` | verificación completa + artefacto subido |
| `pull_request` | cualquiera | verificación completa (sin artefacto publicado) |
| `workflow_dispatch` | cualquiera | ejecución manual para diagnóstico |

```yaml
on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:
```

`concurrency` cancela ejecuciones obsoletas de la misma rama/PR para no gastar minutos ni bloquear la cola:

```yaml
concurrency:
  group: ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```

---

## 3. Etapas del pipeline

Archivo: `.github/workflows/ci.yml`. Job principal `quality`:

| # | Etapa | Comando | Qué demuestra | Si falla |
|---|---|---|---|---|
| 1 | Instalación | `npm ci` | lockfile coherente con `package.json` | el árbol de dependencias está roto o desactualizado |
| 2 | Tipos | `npm run typecheck` | `tsc --noEmit` en app y node | error de tipos (rompe el build igual, pero aquí se identifica solo) |
| 3 | Lint | `npm run lint` | ESLint 9 + reglas de límites entre módulos (`src` ↔ `api` ↔ `shared`) | import cruzado, `no-console`, hook mal usado |
| 4 | Contenido | `npm run content:check` | Zod del contenido, longitudes SEO, slugs únicos, `[PENDIENTE]` tolerable en dev | contenido inválido (debe romperse en CI, no en producción) |
| 5 | Pruebas | `npm run test` | Vitest: unidad, contrato Zod, axe de componentes (189 pruebas en 15 archivos) | regresión funcional o de accesibilidad |
| 6 | Build | `npm run build` | SSG → `dist/` con un HTML por ruta; el `postbuild` normaliza títulos, resuelve el dominio, **inyecta los hashes CSP**, copia `.htaccess` y genera `404.html` | fallo de prerender, import roto, error de plantilla, falta de scripts inline o marcador `[DOMINIO]` sin resolver |
| 7 | Sitemap | `npm run sitemap` | `dist/sitemap.xml` y `dist/robots.txt` desde el manifiesto | sitemap desincronizado de las rutas |
| 8 | Gates del artefacto | `npm run verify:build` | 1 HTML por ruta; **un solo `<title>` y una sola meta description** con longitudes; `lang`; canonical; OG; JSON-LD `Person`; sitemap/robots; 404; `.htaccess` con `ErrorDocument`/CSP/HSTS/nosniff; **cobertura de los hashes de cada script inline** y ausencia de `unsafe-inline` en `script-src`; escaneo de secretos | artefacto no publicable |
| 9 | Invariantes mínimos | `test -f dist/404.html .htaccess sitemap.xml robots.txt` | el artefacto contiene lo que el `.htaccess` promete | falta la copia de `deploy/.htaccess` o el 404 |
| 10 | Artefacto | `actions/upload-artifact` | `dist/` descargable 7 días | sólo informativo |

> Los hashes CSP son **específicos de cada build**: el `.htaccess` subido como artefacto no es comparable entre ejecuciones y no debe reutilizarse de una ejecución anterior.

Job secundario `audit`:

| Etapa | Comando | Bloqueante |
|---|---|---|
| Auditoría de dependencias | `npm audit --audit-level=high` | **no** (`continue-on-error: true`) |

Motivo de que no bloquee: el árbol de dependencias cambia sin control nuestro y un CVE sin parche disponible no debe detener el desarrollo. La revisión de vulnerabilidades **sí** es obligatoria y bloqueante en la checklist de release (`05-checklist-release.md`), donde se decide con contexto (si es explotable en runtime o sólo en build).

---

## 4. Variables del pipeline

Sólo variables **públicas** de build, con placeholders a propósito:

```yaml
env:
  NODE_VERSION: '22.x'
  VITE_SITE_URL: https://example.com
  VITE_API_BASE_URL: https://api.example.com
  VITE_APP_VERSION: 0.0.0-ci
  STRICT_CONTENT: '0'
```

| Variable | Por qué ese valor |
|---|---|
| `VITE_SITE_URL` / `VITE_API_BASE_URL` | el artefacto de CI no se publica: se valida con `example.com` para no filtrar el dominio real en logs ni en artefactos descargables |
| `VITE_APP_VERSION` | identificable como build de CI |
| `STRICT_CONTENT: '0'` | durante el desarrollo el contenido puede tener `[PENDIENTE]`; el release usa `1` |

**Ningún secreto pasa por CI.** No hay `secrets.*` en el workflow. `npm ci` no necesita credenciales; las pruebas del API usan dobles, no la base real.

---

## 5. Caché y duración

| Elemento | Estrategia |
|---|---|
| Dependencias npm | `actions/setup-node` con `cache: npm` (clave por `package-lock.json`) |
| Build de Vite | sin caché entre ejecuciones: el artefacto debe ser reproducible desde cero |
| Duración objetivo | 3–6 min con caché caliente; 20 min de `timeout-minutes` como red de seguridad |

Si la caché se corrompe: borrar la entrada desde *Actions → Caches* y relanzar. `npm ci` siempre reinstala desde el lockfile, así que una caché rancia no altera el resultado, sólo el tiempo.

---

## 6. Permisos y cadena de suministro

```yaml
permissions:
  contents: read
```

| Control | Implementación |
|---|---|
| Token de GitHub | `contents: read` explícito; sin `write` en PRs de forks |
| Credenciales en checkout | `persist-credentials: false` (el token no queda en `.git/config`) |
| Acciones de terceros | fijadas por **SHA de commit**, con la versión en comentario: `actions/checkout@11d5960… # v4`, `actions/setup-node@49933ea… # v4`, `actions/upload-artifact@ea165f8… # v4` |
| Acciones no oficiales | ninguna |
| Scripts de instalación | `npm ci` ejecuta sólo lo que declare el lockfile; `allowScripts` de `package.json` limita binarios nativos (`esbuild`, `sharp`) |
| Secretos | prohibidos en el workflow y en el repositorio |
| Actualizaciones de dependencias | Dependabot (npm semanal, acciones mensual) **sin auto-merge** |

**Actualizar una acción** (procedimiento):

```bash
# resolver el SHA de la etiqueta y sustituirlo en .github/workflows/ci.yml
git ls-remote https://github.com/actions/checkout refs/tags/v4
```

Se cambia el SHA, se anota la versión en el comentario y se abre PR. Nunca se usa una etiqueta móvil (`v4`) como referencia ejecutable.

**Dependabot (`.github/dependabot.yml`):** activado para `npm` (semanal, lunes 06:00 UTC, máximo 5 PRs) y `github-actions` (mensual). **Sin auto-merge**: cada PR pasa por `ci` y por revisión humana; las actualizaciones de acciones se fijan después por SHA. No toca el workflow actual ni añade secretos.

---

## 7. Lo que el pipeline no hace (y por qué)

| No hace | Motivo | Dónde ocurre entonces |
|---|---|---|
| `git push`, `merge`, tags | el `lead` es el único dueño del historial (AGENTS.md) | manual, aprobado |
| Subir a Hostinger (FTP/SFTP) | requiere credenciales y decisión humana | `04-release.md` §5 |
| `vercel deploy` | ídem | `04-release.md` §7 |
| Migraciones contra Neon | pueden ser destructivas | `04-release.md` §11, con aprobación |
| Lighthouse CI / axe en URL real | necesita el artefacto servido y una URL estable | H8, manual (`docs/qa/`) |
| Publicar paquetes | el proyecto es privado | — |

Esto es deliberado: automatizar el deploy sin un entorno de staging con paridad real añadiría un camino de publicación sin supervisión a un sistema con 0 presupuesto y un solo operador. El coste de un release manual es ~15 min; el de un deploy automático mal configurado puede ser el sitio caído sin que nadie lo note.

---

## 8. Equivalencia local ↔ CI

Antes de cualquier commit, el `lead` ejecuta exactamente lo mismo:

```powershell
npm ci
npm run ci        # typecheck && lint && content:check && test && build && sitemap && verify:build
```

Y, para el release:

```powershell
$env:STRICT_CONTENT = '1'
$env:SITE_DOMAIN = '[DOMINIO]'          # si falta, postbuild usa el host de VITE_SITE_URL
$env:VITE_SITE_URL = 'https://[DOMINIO]'
$env:VITE_API_BASE_URL = 'https://api.[DOMINIO]'
$env:APP_VERSION = '<version de package.json>'   # sólo para el panel de Vercel, no para el build
npm run build          # incluye postbuild: dominio + hashes CSP + .htaccess + 404.html
npm run sitemap
npm run verify:build
```

`npm run ci` es el contrato: si CI y local divergen, gana CI (es el entorno reproducible).

> El `postbuild` ya deja `dist/.htaccess` listo. **No** se ejecuta `scripts/release-htaccess.mjs`: quedó obsoleto y sobrescribiría el archivo con la plantilla sin hashes ni dominio.

---

## 9. Diagnóstico de fallos frecuentes

| Síntoma | Causa probable | Acción |
|---|---|---|
| `npm ci` falla con "lock file out of sync" | `package.json` cambió sin regenerar `package-lock.json` | `npm install` local, commit del lockfile |
| `typecheck` pasa en local y falla en CI | mayúsculas/minúsculas en imports (Windows no distingue, Linux sí) | corregir el caso exacto del path |
| `content:check` falla por `[PENDIENTE]` | `STRICT_CONTENT=1` en local | usar `0` en desarrollo; `1` sólo para release |
| `verify:build` falla por metadatos | el manifiesto de rutas y el HTML generado divergen, o hay más de un `<title>`/description | revisar `src/routes.tsx`, el head de cada página y el `postbuild` |
| `verify:build` falla por hash CSP | un script inline se generó después de calcular los hashes, o se editó `dist/.htaccess` | reconstruir (`npm run build`); **nunca** editar el `.htaccess` del artefacto |
| `postbuild` falla con "quedó el marcador `[DOMINIO]`" | no hay `SITE_DOMAIN` ni `VITE_SITE_URL` utilizable | definir `SITE_DOMAIN` antes del build |
| `test -f dist/.htaccess` falla | el `postbuild` no se ejecutó (build interrumpido) | `npm run build` completo |
| Job `audit` en rojo sin bloquear | dependencia vulnerable conocida | evaluar en la checklist de release; actualizar si hay parche |
| Ejecución cancelada | `concurrency` canceló una ejecución anterior | relanzar desde *Actions → Re-run* |

---

## 10. Evolución prevista (no implementada)

| Mejora | Cuándo tendría sentido | Por qué no ahora |
|---|---|---|
| Job de deploy con `lftp` a Hostinger | si el release manual empieza a fallar por prisa | requiere secretos FTP en GitHub y aprobación explícita de despliegue |
| Job de deploy a Vercel (`vercel --prod`) | si los cambios de API se vuelven frecuentes | mismo motivo; añade credencial de despliegue |
| Lighthouse CI con presupuesto | cuando exista URL estable con contenido real | necesita el sitio publicado y contenido definitivo (H8) |
| Staging automatizado por PR | si hay más de un colaborador | coste y superficie desproporcionados hoy |
| Auto-merge de Dependabot | nunca sin un gate de QA que valide el sitio generado | el merge sigue siendo decisión del `lead` |

Cualquier incorporación pasa por `lead` y por la checklist de release.
