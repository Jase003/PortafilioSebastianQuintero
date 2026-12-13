import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'

const root = process.cwd()
mkdirSync(resolve(root, 'public/og'), { recursive: true })
mkdirSync(resolve(root, 'public/cv'), { recursive: true })
mkdirSync(resolve(root, 'public/fonts'), { recursive: true })

async function generateOgImage() {
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#0A0A0A"/>
    <rect x="72" y="72" width="8" height="120" fill="#880000"/>
    <text x="112" y="120" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="#A3A3A3" letter-spacing="6">PORTAFOLIO</text>
    <text x="112" y="200" font-family="Arial, Helvetica, sans-serif" font-size="64" font-weight="bold" fill="#FFFFFF">Sebastián Quintero</text>
    <text x="112" y="270" font-family="Arial, Helvetica, sans-serif" font-size="32" fill="#FF4D4D">Desarrollador web</text>
    <text x="112" y="360" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="#A3A3A3">Proyectos documentados · Accesibilidad · Rendimiento</text>
    <rect x="112" y="430" width="240" height="4" fill="#880000"/>
    <text x="112" y="520" font-family="Arial, Helvetica, sans-serif" font-size="22" fill="#A3A3A3">[DOMINIO]</text>
  </svg>`

  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(resolve(root, 'public/og/default.png'))
  console.log('og/default.png generado (1200x630)')
}

async function generateAppleIcon() {
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="8" fill="#880000"/>
    <text x="32" y="43" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="bold" fill="#FFFFFF" text-anchor="middle">SQ</text>
  </svg>`

  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(resolve(root, 'public/apple-touch-icon.png'))
  console.log('apple-touch-icon.png generado (180x180)')
}

function escapePdfText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

function buildPdf(lines: { text: string; size: number; y: number; bold?: boolean }[]): Buffer {
  const content = lines
    .map(
      (line) =>
        `BT /${line.bold ? 'F2' : 'F1'} ${line.size} Tf 1 0 0 1 72 ${line.y} Tm (${escapePdfText(line.text)}) Tj ET`,
    )
    .join('\n')

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
  ]

  let pdf = '%PDF-1.4\n'
  const offsets: number[] = [0]
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, 'latin1'))
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`
  })

  const xrefOffset = Buffer.byteLength(pdf, 'latin1')
  pdf += `xref\n0 ${objects.length + 1}\n`
  pdf += '0000000000 65535 f \n'
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`
  })
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`

  return Buffer.from(pdf, 'latin1')
}

function generateCvPlaceholder() {
  const pdf = buildPdf([
    { text: 'CURRICULUM VITAE', size: 22, y: 760, bold: true },
    { text: 'SEBASTIAN QUINTERO', size: 16, y: 724, bold: true },
    { text: 'Desarrollador web - Estudiante de ingenieria', size: 11, y: 702 },
    { text: '', size: 11, y: 680 },
    { text: 'Documento provisional.', size: 12, y: 650, bold: true },
    { text: 'Este archivo se reemplaza por el CV definitivo antes de publicar el sitio.', size: 10, y: 630 },
    { text: 'Los datos personales y el dominio quedan pendientes de confirmacion.', size: 10, y: 612 },
    { text: '', size: 10, y: 590 },
    { text: 'Ver la version web del perfil en el portafolio.', size: 10, y: 570 },
  ])

  const target = resolve(root, 'public/cv/sebastian-quintero-cv.pdf')
  writeFileSync(target, pdf)
  console.log('cv/sebastian-quintero-cv.pdf provisional generado')
}

function ensureEnvExample() {
  const target = resolve(root, '.env.example')
  try {
    readFileSync(target)
  } catch {
    console.warn('Aviso: .env.example no existe')
  }
}

await generateOgImage()
await generateAppleIcon()
generateCvPlaceholder()
copyFileSync(
  resolve(root, 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'),
  resolve(root, 'public/fonts/inter-latin.woff2'),
)
console.log('fonts/inter-latin.woff2 copiado (subset latin)')
ensureEnvExample()
