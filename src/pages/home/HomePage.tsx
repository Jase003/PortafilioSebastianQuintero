import { JsonLd } from '@/components/seo/JsonLd'
import { Seo } from '@/components/seo/Seo'
import { ContactSection } from '@/components/sections/home/ContactSection'
import { ExperienceSection } from '@/components/sections/home/ExperienceSection'
import { HeroSection } from '@/components/sections/home/HeroSection'
import { ProjectsSection } from '@/components/sections/home/ProjectsSection'
import { profile } from '@/content/profile'
import { projects, sortedProjects } from '@/content/projects'
import { getRouteMeta } from '@/content/route-meta'
import { site } from '@/content/site'
import { siteUrl } from '@/lib/seo'

const meta = getRouteMeta('/')

export default function HomePage() {
  const featured = sortedProjects().filter((project) => project.featured)
  const list = featured.length > 0 ? featured.slice(0, 2) : sortedProjects().slice(0, 2)

  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    jobTitle: profile.role,
    url: siteUrl,
    image: `${siteUrl}/og/default.png`,
    sameAs: profile.links.map((link) => link.href),
  }

  return (
    <>
      <Seo title={meta.title} description={meta.description} path={meta.path} />
      <JsonLd data={person} />

      <HeroSection profile={profile} cvPath={site.cvPath} cvFileName={site.cvFileName} />

      <ExperienceSection
        title="Experiencia"
        description="Cómo trabajo y qué puedes esperar de un proyecto conmigo."
        items={profile.approach}
      />

      <ProjectsSection
        title="Proyectos"
        description="Casos de estudio con el problema, mi rol y las decisiones técnicas. Sin capturas decorativas."
        totalLabel={`Ver los ${projects.length} proyectos →`}
        projects={list}
        emptyText="Portafolio en construcción: estoy publicando los primeros casos de estudio."
      />

      <ContactSection
        title="¿Buscas a alguien para tu equipo o un proyecto?"
        description="Cuéntame el contexto y el plazo. Respondo por correo con una propuesta concreta."
        availability={profile.availability}
        cvPath={site.cvPath}
        cvFileName={site.cvFileName}
      />
    </>
  )
}
