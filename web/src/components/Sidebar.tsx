import {
  Briefcase,
  ExternalLink,
  FileSearch,
  LayoutDashboard,
  Map as MapIcon,
  Sparkles,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  soon?: boolean
}

// Les rubriques « bientôt » attendent des données que le pipeline ne produit pas encore.
// `key` est ce que l'appli compare pour savoir quelle rubrique est active.
const NAV: (NavItem & { key: string })[] = [
  { key: '#overview', href: '/#overview', label: "Vue d'ensemble", icon: LayoutDashboard },
  { key: '/offres', href: '/offres', label: 'Offres', icon: FileSearch },
  { key: '#salaries', href: '/#salaries', label: 'Salaires', icon: Wallet },
  { key: '#hiring', href: '/#hiring', label: 'Recrutement', icon: Briefcase },
  { key: '#trend', href: '/#trend', label: 'Tendances', icon: TrendingUp, soon: true },
  { key: '#regions', href: '/#regions', label: 'Régions', icon: MapIcon, soon: true },
  { key: '#skills', href: '/#skills', label: 'Compétences', icon: Sparkles, soon: true },
]

export function Sidebar({ active }: { active: string }) {
  return (
    <aside className="sidebar">
      <a className="sidebar-brand" href="/">
        <img src="/favicon.svg" alt="" width="36" height="36" />
        <span>
          Observatoire
          <small>IA & Data</small>
        </span>
      </a>

      <nav aria-label="Rubriques">
        <ul className="nav">
          {NAV.map(({ key, href, label, icon: Icon, soon }) => (
            <li key={key}>
              <a
                href={href}
                className={active === key ? 'nav-link is-active' : 'nav-link'}
                aria-current={active === key ? 'true' : undefined}
              >
                <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                <span className="nav-label">{label}</span>
                {soon && <span className="nav-soon">bientôt</span>}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar-card">
        <p className="sidebar-card-title">Données ouvertes</p>
        <p>Offres collectées chaque jour sur Adzuna, classées par métier avec dbt et DuckDB.</p>
        <a className="sidebar-card-link" href="https://github.com/fadouaY/job-market-agent">
          Voir le code
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      </div>
    </aside>
  )
}
