import { Seo } from '@/components/seo/Seo'
import { PrivacyView } from '@/components/sections/privacy/PrivacyView'
import { privacyPolicy } from '@/content/privacy'
import { getRouteMeta } from '@/content/route-meta'

const meta = getRouteMeta('/privacidad/')

export default function PrivacyPage() {
  return (
    <>
      <Seo title={meta.title} description={meta.description} path={meta.path} />
      <PrivacyView policy={privacyPolicy} />
    </>
  )
}
