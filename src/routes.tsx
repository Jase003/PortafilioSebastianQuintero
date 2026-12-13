import type { RouteRecord } from 'vite-react-ssg'
import RootLayout from '@/layouts/RootLayout'
import HomePage from '@/pages/home/HomePage'
import ProjectsPage from '@/pages/projects/ProjectsPage'
import ProjectDetailPage from '@/pages/project-detail/ProjectDetailPage'
import AboutPage from '@/pages/about/AboutPage'
import ServicesPage from '@/pages/services/ServicesPage'
import PrivacyPage from '@/pages/privacy/PrivacyPage'
import ThanksPage from '@/pages/contact-thanks/ThanksPage'
import ContactPage from '@/pages/contact/ContactPage'
import NotFoundPage from '@/pages/not-found/NotFoundPage'
import { projects } from '@/content/projects'

export const routes: RouteRecord[] = [
  {
    path: '/',
    element: <RootLayout />,
    entry: 'src/layouts/RootLayout.tsx',
    children: [
      { index: true, element: <HomePage /> },
      { path: 'proyectos/', element: <ProjectsPage /> },
      {
        path: 'proyectos/:slug/',
        element: <ProjectDetailPage />,
        getStaticPaths: () => projects.map((project) => `proyectos/${project.slug}/`),
      },
      { path: 'sobre-mi/', element: <AboutPage /> },
      { path: 'servicios/', element: <ServicesPage /> },
      { path: 'contacto/', element: <ContactPage /> },
      { path: 'contacto/gracias/', element: <ThanksPage /> },
      { path: 'privacidad/', element: <PrivacyPage /> },
      { path: '404/', element: <NotFoundPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
