#!/usr/bin/env node
/**
 * OBSOLETO — no usar.
 *
 * `scripts/postbuild.ts` copia `deploy/.htaccess` al artefacto, resuelve el
 * dominio de la CSP (`SITE_DOMAIN` o `VITE_SITE_URL`) e inyecta los hashes
 * SHA-256 de los scripts inline del SSG. Hacerlo a mano produciría un
 * `.htaccess` sin hashes y rompería la CSP en producción.
 *
 * Este archivo se conserva únicamente para que un runbook antiguo falle de
 * forma explícita en lugar de publicar un artefacto inseguro. Se eliminará
 * cuando el autor lo confirme.
 *
 * Uso correcto:
 *   npm run build && npm run verify:build
 */
console.error(
  [
    'release-htaccess.mjs está obsoleto y se niega a modificar dist/.htaccess.',
    'El build ya resuelve el dominio e inyecta los hashes CSP:',
    '  npm run build',
    '  npm run verify:build',
    'No edites dist/.htaccess a mano.',
  ].join('\n'),
)
process.exit(1)
