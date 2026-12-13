import { Seo } from '@/components/seo/Seo'
import { ServicesView } from '@/components/sections/services/ServicesView'
import { getRouteMeta } from '@/content/route-meta'
import { services } from '@/content/services'

const meta = getRouteMeta('/servicios/')

export default function ServicesPage() {
  return (
    <>
      <Seo title={meta.title} description={meta.description} path={meta.path} />
      <ServicesView services={services} />
    </>
  )
}
