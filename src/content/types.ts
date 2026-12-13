export const PENDING = '[PENDIENTE]'

export type ProjectType = 'academico' | 'personal' | 'profesional'

export interface ProjectSections {
  problem: string
  role: string
  decisions: string
  result: string
  learnings: string
}

export interface Project {
  slug: string
  title: string
  summary: string
  featured: boolean
  year: number
  type: ProjectType
  technologies: string[]
  repositoryUrl?: string
  demoUrl?: string
  cover?: { src: string; alt: string }
  sections: ProjectSections
}

export interface Service {
  id: string
  name: string
  audience: string
  includes: string[]
  excludes: string[]
  process: string[]
  timeframe: string
  priceNote: string
}

export interface ProfileLink {
  label: string
  href: string
  rel?: string
}

export interface Profile {
  name: string
  role: string
  valueProposition: string
  location: string
  university: string
  program: string
  semester: string
  availability: string
  photo?: { src: string; alt: string }
  links: ProfileLink[]
  skills: { area: string; items: string[] }[]
  approach: string[]
}

export interface PrivacySection {
  id: string
  title: string
  body: string
}

export interface PrivacyPolicy {
  version: string
  updatedAt: string
  controller: string
  purpose: string
  dataCollected: string[]
  legalBasis: string
  retention: string
  rights: string
  contactChannel: string
  sections: PrivacySection[]
}

export interface RouteMeta {
  path: string
  title: string
  description: string
  changefreq: 'weekly' | 'monthly' | 'yearly'
  priority: number
  noindex?: boolean
}
