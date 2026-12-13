import { Seo } from '@/components/seo/Seo'
import { AboutView } from '@/components/sections/about/AboutView'
import { profile } from '@/content/profile'
import { getRouteMeta } from '@/content/route-meta'
import { site } from '@/content/site'

const meta = getRouteMeta('/sobre-mi/')

export default function AboutPage() {
  return (
    <>
      <Seo title={meta.title} description={meta.description} path={meta.path} />
      <AboutView profile={profile} cvPath={site.cvPath} cvFileName={site.cvFileName} />
    </>
  )
}
