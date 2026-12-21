import { useEffect, useState } from 'react'

import { Sidebar } from './components/Sidebar'
import { DashboardPage } from './pages/DashboardPage'
import { OffersPage } from './pages/OffersPage'

/** Rubrique active : la page (/offres) ou, sur le tableau de bord, l'ancre (#salaries…). */
function useLocation() {
  const read = () =>
    window.location.pathname.startsWith('/offres') ? '/offres' : window.location.hash || '#overview'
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
  const onOffers = location === '/offres'

  return (
    <div className="shell">
      <Sidebar active={location} />
      <main className="content" id="overview">
        {onOffers ? <OffersPage /> : <DashboardPage />}
        <footer className="colophon">Un projet de Fadoua Yaakoubi. Source des offres : Adzuna.</footer>
      </main>
    </div>
  )
}
