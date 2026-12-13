import { z } from 'zod'

const PENDING_TOKEN = '[PENDIENTE]'
const noAngleBrackets = (value: string) => !/[<>]/.test(value)

export const projectSchema = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]{1,63}$/, 'slug inválido: minúsculas, números y guiones'),
  title: z.string().min(3).max(60),
  summary: z.string().min(20).max(160),
  featured: z.boolean(),
  year: z.number().int().min(2015).max(2100),
  type: z.enum(['academico', 'personal', 'profesional']),
  technologies: z.array(z.string().min(1).max(30)).min(1).max(8),
  repositoryUrl: z.string().url().optional(),
  demoUrl: z.string().url().optional(),
  cover: z.object({ src: z.string().min(1), alt: z.string().min(5).max(160) }).optional(),
  sections: z.object({
    problem: z.string().min(40),
    role: z.string().min(40),
    decisions: z.string().min(40),
    result: z.string().min(20),
    learnings: z.string().min(20),
  }),
})

export const serviceSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{1,63}$/),
  name: z.string().min(3).max(60),
  audience: z.string().min(10),
  includes: z.array(z.string().min(5)).min(1).max(8),
  excludes: z.array(z.string().min(5)).min(1).max(8),
  process: z.array(z.string().min(3)).min(2).max(6),
  timeframe: z.string().min(3),
  priceNote: z.string().min(3),
})

export const profileSchema = z.object({
  name: z.string().min(2),
  role: z.string().min(2),
  valueProposition: z.string().min(20).max(220),
  location: z.string().min(2),
  university: z.string().min(2),
  program: z.string().min(2),
  semester: z.string().min(1),
  availability: z.string().min(5),
  photo: z.object({ src: z.string().min(1), alt: z.string().min(5) }).optional(),
  links: z.array(
    z.object({
      label: z.string().min(2),
      href: z.string().url(),
      rel: z.string().optional(),
    }),
  ),
  skills: z
    .array(z.object({ area: z.string().min(2), items: z.array(z.string().min(1)).min(1) }))
    .min(1),
  approach: z.array(z.string().min(10)).min(1),
})

export const privacySchema = z.object({
  version: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  controller: z.string().min(5),
  purpose: z.string().min(20),
  dataCollected: z.array(z.string().min(2)).min(1),
  legalBasis: z.string().min(10),
  retention: z.string().min(5),
  rights: z.string().min(20),
  contactChannel: z.string().min(5),
  sections: z
    .array(z.object({ id: z.string().min(2), title: z.string().min(3), body: z.string().min(20) }))
    .min(3),
})

export const routeMetaSchema = z.object({
  path: z.string().startsWith('/'),
  title: z.string().min(5).max(60),
  description: z.string().min(40).max(160),
  changefreq: z.enum(['weekly', 'monthly', 'yearly']),
  priority: z.number().min(0).max(1),
  noindex: z.boolean().optional(),
})

export const siteSchema = z.object({
  name: z.string().min(2),
  shortName: z.string().min(2),
  locale: z.literal('es-CO'),
  nav: z.array(z.object({ label: z.string().min(2), href: z.string().startsWith('/') })).min(4),
})

export const pendingSchema = z.string().refine(noAngleBrackets, 'no se permiten < o >')

export function containsPending(value: unknown): boolean {
  if (typeof value === 'string') return value.includes(PENDING_TOKEN)
  if (Array.isArray(value)) return value.some(containsPending)
  if (value && typeof value === 'object') return Object.values(value).some(containsPending)
  return false
}
