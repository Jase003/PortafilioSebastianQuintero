# DevOps

Esta carpeta la mantiene el agente `devops` para documentar la preparación de release.

## Artefactos

- `01-infraestructura.md`: topología real (Hostinger + Vercel + Neon + Resend), red, almacenamiento, recursos, coste y límites de seguridad.
- `02-ci-cd.md`: pipeline, etapas, permisos, caché, artefactos y gestión de secretos.
- `03-entornos.md`: local, preview de CI, staging efímero y producción; paridad, datos y promoción.
- `04-release.md`: publicación, smoke tests, rollback ≤ 5 min, backups, correo (SPF/DKIM/DMARC), monitor y runbooks.
- `05-checklist-release.md`: checklist marcable por release y estado actual del repositorio.

## Archivos de infraestructura

- `deploy/.htaccess`: servidor de producción (404 real, cabeceras, caché, compresión, `noindex` provisional).
- `.github/workflows/ci.yml`: verificación (sin despliegue).
- `vercel.json`: funciones Node 22, cron diario y cabeceras del API.
- `scripts/release-htaccess.mjs`: copia `deploy/.htaccess` a `dist/` y resuelve el dominio de la CSP.

`devops` prepara y valida; no ejecuta despliegues reales. El `lead` confirma con el usuario antes de publicar.
