import { useEffect, useState } from 'react'

import { LanguageSwitch } from './components/LanguageSwitch'
import { Sidebar } from './components/Sidebar'
import { useI18n } from './i18n/context'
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
  const { t } = useI18n()
  const page =
    location === '/offres' ? <OffersPage /> : location === '/competences' ? <SkillsPage /> : <DashboardPage />

  return (
    <div className="shell">
      <Sidebar active={location} />
      <main className="content" id="overview">
        {/* Sur téléphone, la barre latérale devient une barre du bas : le sélecteur vient ici. */}
        <LanguageSwitch className="lang-switch-mobile" />
        {page}
        <footer className="colophon">{t.colophon}</footer>
      </main>
    </div>
  )
}
