import { readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const root = process.cwd()
const dist = resolve(root, 'dist')

function siteHost(): string {
  if (process.env.SITE_DOMAIN) return process.env.SITE_DOMAIN
  try {
    return new URL(process.env.VITE_SITE_URL ?? 'https://example.com').host
  } catch {
    return 'example.com'
  }
}

async function main() {
  if (!existsSync(dist)) {
    throw new Error('dist/ no existe: ejecuta el build antes del postbuild')
  }

  const htaccessSource = resolve(root, 'deploy/.htaccess')
  if (!existsSync(htaccessSource)) {
    throw new Error('deploy/.htaccess no existe')
  }

  const host = siteHost()
  const htaccess = (await readFile(htaccessSource, 'utf8')).replaceAll('[DOMINIO]', host)
  await writeFile(resolve(dist, '.htaccess'), htaccess, 'utf8')
  console.log(`postbuild: .htaccess copiado a dist/ (dominio: ${host})`)

  const notFoundSource = resolve(dist, '404/index.html')
  if (!existsSync(notFoundSource)) {
    throw new Error('dist/404/index.html no existe: el manifiesto de rutas no incluye 404')
  }
  const html = await readFile(notFoundSource, 'utf8')
  const withNoindex = html.includes('name="robots"')
    ? html
    : html.replace('</head>', '<meta name="robots" content="noindex, nofollow" /></head>')
  await writeFile(resolve(dist, '404.html'), withNoindex, 'utf8')
  await rm(resolve(dist, '404'), { recursive: true, force: true })
  console.log('postbuild: 404.html generado y /404/ eliminado')

  if (htaccess.includes('[DOMINIO]')) {
    throw new Error('postbuild: quedó el marcador [DOMINIO] en dist/.htaccess')
  }
}

await main()
