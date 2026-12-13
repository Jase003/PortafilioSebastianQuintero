#!/usr/bin/env node
/**
 * release-htaccess.mjs
 *
 * Copia deploy/.htaccess a dist/.htaccess (el artefacto que viaja a Hostinger)
 * y sustituye el marcador [DOMINIO] de la CSP por el dominio real.
 *
 * Uso:
 *   SITE_DOMAIN=midominio.com node scripts/release-htaccess.mjs
 *   node scripts/release-htaccess.mjs            # conserva [DOMINIO] (sólo dev)
 *
 * Pensado para ejecutarse tras el build. El enganche automático sería un script
 * "postbuild" en package.json, que pertenece a lead/frontend; mientras no
 * exista, este script se ejecuta a mano en el runbook de release
 * (docs/devops/04-release.md §3).
 *
 * Sin dependencias externas. Sale con código 1 ante cualquier condición que
 * haría publicar un artefacto incorrecto.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SRC = resolve('deploy/.htaccess');
const DEST_DIR = resolve('dist');
const DEST = resolve(DEST_DIR, '.htaccess');
const PLACEHOLDER = '[DOMINIO]';

function fail(message) {
  console.error(`[release-htaccess] ERROR: ${message}`);
  process.exit(1);
}

if (!existsSync(SRC)) fail('no existe deploy/.htaccess');
if (!existsSync(DEST_DIR)) fail('no existe dist/: ejecuta el build antes de este script');

const domain = (process.env.SITE_DOMAIN ?? '').trim();
const raw = readFileSync(SRC, 'utf8');

let content = raw;
if (domain) {
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) {
    fail(
      `SITE_DOMAIN no parece un dominio válido: "${domain}" (usa el host, sin https:// ni barra final)`,
    );
  }
  content = content.replaceAll(PLACEHOLDER, domain);
}

// Invariantes del artefacto: si el .htaccess de origen pierde una de estas
// directivas, el release no puede continuar (01-stack.md §6.3, gate 8).
const required = [
  'DirectoryIndex index.html',
  'Options -MultiViews',
  'ErrorDocument 404 /404.html',
  'Strict-Transport-Security',
  'Content-Security-Policy',
  'X-Content-Type-Options',
  'Referrer-Policy',
  'Permissions-Policy',
];
const missing = required.filter((directive) => !content.includes(directive));
if (missing.length > 0) fail(`deploy/.htaccess no contiene: ${missing.join(', ')}`);

writeFileSync(DEST, content, 'utf8');

if (content.includes(PLACEHOLDER)) {
  console.warn(
    '[release-htaccess] AVISO: dist/.htaccess conserva [DOMINIO]. Es válido para revisar en local, ' +
      'NO para publicar: la CSP bloquearía el formulario. Repite con SITE_DOMAIN=<dominio real>.',
  );
} else {
  console.log(`[release-htaccess] dist/.htaccess listo (dominio: ${domain}).`);
}
