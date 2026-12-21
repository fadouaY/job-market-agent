import { useEffect, useState } from 'react'

import { Sidebar } from './components/Sidebar'
import { DashboardPage } from './pages/DashboardPage'
import { OffersPage } from './pages/OffersPage'
import { SkillsPage } from './pages/SkillsPage'

const PAGES = ['/offres', '/competences']

/** Rubrique active : la page (/offres…) ou, sur le tableau de bord, l'ancre (#salaries…). */
function useLocation() {
  const read = () =>
    PAGES.find((p) => window.location.pathname.startsWith(p)) ?? (window.location.hash || '#overview')
  const [location, setLocation] = useState(read)
  useEffect(() => {
    const onChange = () => setLocation(read())
    window.addEventListener('hashchange', onChange)
    window.addEventListener('popstate', onChange)
    return () => {
      window.removeEventListener('hashchange', onChange)
      window.removeEventListener('popstate', onChange)
    }
  }, [])
  return location
}

export default function App() {
  const location = useLocation()
  const page =
    location === '/offres' ? <OffersPage /> : location === '/competences' ? <SkillsPage /> : <DashboardPage />

  return (
    <div className="shell">
      <Sidebar active={location} />
      <main className="content" id="overview">
        {page}
        <footer className="colophon">Un projet de Fadoua Yaakoubi. Source des offres : Adzuna.</footer>
      </main>
    </div>
  )
}
