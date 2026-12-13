import type { RouteRecord } from 'vite-react-ssg'
import RootLayout from '@/layouts/RootLayout'
import HomePage from '@/pages/home/HomePage'
import { projects } from '@/content/projects'

/**
 * El inicio se carga de forma inmediata (es la ruta de entrada y define el LCP).
 * El resto se divide por ruta para reducir el JavaScript inicial.
 */
export const routes: RouteRecord[] = [
  {
    path: '/',
    element: <RootLayout />,
    entry: 'src/layouts/RootLayout.tsx',
    children: [
      { index: true, element: <HomePage /> },
      {
        path: 'proyectos/',
        lazy: async () => ({ Component: (await import('@/pages/projects/ProjectsPage')).default }),
      },
      {
        path: 'proyectos/:slug/',
        lazy: async () => ({
          Component: (await import('@/pages/project-detail/ProjectDetailPage')).default,
        }),
        getStaticPaths: () => projects.map((project) => `proyectos/${project.slug}/`),
      },
      {
        path: 'sobre-mi/',
        lazy: async () => ({ Component: (await import('@/pages/about/AboutPage')).default }),
      },
      {
        path: 'servicios/',
        lazy: async () => ({ Component: (await import('@/pages/services/ServicesPage')).default }),
      },
      {
        path: 'contacto/',
        lazy: async () => ({ Component: (await import('@/pages/contact/ContactPage')).default }),
      },
      {
        path: 'contacto/gracias/',
        lazy: async () => ({
          Component: (await import('@/pages/contact-thanks/ThanksPage')).default,
        }),
      },
      {
        path: 'privacidad/',
        lazy: async () => ({ Component: (await import('@/pages/privacy/PrivacyPage')).default }),
      },
      {
        path: '404/',
        lazy: async () => ({ Component: (await import('@/pages/not-found/NotFoundPage')).default }),
      },
      {
        path: '*',
        lazy: async () => ({ Component: (await import('@/pages/not-found/NotFoundPage')).default }),
      },
    ],
  },
]
