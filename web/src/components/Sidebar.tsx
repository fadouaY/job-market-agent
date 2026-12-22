import {
  Briefcase,
  FileSearch,
  LayoutDashboard,
  Map as MapIcon,
  Sparkles,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

import type { Messages } from '../i18n/messages'
import { useI18n } from '../i18n/context'
import { LanguageSwitch } from './LanguageSwitch'

interface NavItem {
  href: string
  label: keyof Messages['nav']
  icon: LucideIcon
  soon?: boolean
}

// Les rubriques « bientôt » attendent des données que le pipeline ne produit pas encore.
// `key` est ce que l'appli compare pour savoir quelle rubrique est active.
const NAV: (NavItem & { key: string })[] = [
  { key: '#overview', href: '/#overview', label: 'overview', icon: LayoutDashboard },
  { key: '/offres', href: '/offres', label: 'offers', icon: FileSearch },
  { key: '#salaries', href: '/#salaries', label: 'salaries', icon: Wallet },
  { key: '#hiring', href: '/#hiring', label: 'hiring', icon: Briefcase },
  { key: '#trend', href: '/#trend', label: 'trend', icon: TrendingUp, soon: true },
  { key: '#regions', href: '/#regions', label: 'regions', icon: MapIcon, soon: true },
  { key: '/competences', href: '/competences', label: 'skills', icon: Sparkles },
]

export function Sidebar({ active }: { active: string }) {
  const { t } = useI18n()
  return (
    <aside className="sidebar">
      <a className="sidebar-brand" href="/">
        <img src="/favicon.svg" alt="" width="32" height="32" />
        <span>
          Pivot
          <small>{t.brandSub}</small>
        </span>
      </a>

      <nav aria-label={t.nav.label}>
        <ul className="nav">
          {NAV.map(({ key, href, label, icon: Icon, soon }) => (
            <li key={key}>
              <a
                href={href}
                className={active === key ? 'nav-link is-active' : 'nav-link'}
                aria-current={active === key ? 'true' : undefined}
              >
                <Icon size={17} strokeWidth={1.6} aria-hidden="true" />
                <span className="nav-label">{t.nav[label]}</span>
                {soon && <span className="nav-soon">{t.nav.soon}</span>}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar-foot">
        <LanguageSwitch className="lang-switch-sidebar" />
      </div>
    </aside>
  )
}
