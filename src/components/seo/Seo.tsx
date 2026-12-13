import { Head } from 'vite-react-ssg'
import { canonicalUrl, defaultOgImage, defaultOgLocale } from '@/lib/seo'
import { site } from '@/content/site'

interface SeoProps {
  title: string
  description: string
  path: string
  noindex?: boolean
  ogType?: 'website' | 'article'
}

export function Seo({ title, description, path, noindex = false, ogType = 'website' }: SeoProps) {
  const canonical = canonicalUrl(path)
  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      {noindex ? <meta name="robots" content="noindex, nofollow" /> : null}
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content={site.name} />
      <meta property="og:locale" content={defaultOgLocale} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={defaultOgImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={defaultOgImage} />
    </Head>
  )
}
