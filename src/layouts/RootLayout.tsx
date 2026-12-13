import { Outlet } from 'react-router-dom'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { SkipLink } from '@/components/layout/SkipLink'

export default function RootLayout() {
  return (
    <>
      <SkipLink />
      <Header />
      <main id="contenido" tabIndex={-1} className="min-h-[60vh]">
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
