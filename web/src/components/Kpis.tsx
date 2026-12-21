import { Briefcase, FileSearch, GraduationCap, Wallet, type LucideIcon } from 'lucide-react'

import type { OffersByRoleMonth, SalaryByRole } from '../api'
import { formatCount, formatEuros, formatMonth, isCatchAll } from '../format'

interface Kpi {
  label: string
  value: string
  hint: string
  icon: LucideIcon
  tone: 'violet' | 'teal' | 'amber' | 'rose'
  /** Valeur en mots (un métier) plutôt qu'un nombre : affichée plus petit. */
  isText?: boolean
  /** Part entre 0 et 1 : affichée en jauge circulaire à la place de l'icône. */
  ratio?: number
}

/** Jauge circulaire : un arc violet dont la longueur suit la part. */
function Ring({ ratio }: { ratio: number }) {
  const r = 20
  const c = 2 * Math.PI * r
  return (
    <svg className="kpi-ring" viewBox="0 0 52 52" aria-hidden="true">
      <circle cx="26" cy="26" r={r} className="ring-track" />
      <circle
        cx="26"
        cy="26"
        r={r}
        className="ring-value"
        strokeDasharray={`${c * ratio} ${c}`}
        transform="rotate(-90 26 26)"
      />
    </svg>
  )
}

/** Quatre indicateurs calculés à partir des tables gold : aucun chiffre n'est saisi à la main. */
function computeKpis(salaries: SalaryByRole[], volumes: OffersByRoleMonth[]): Kpi[] {
  const total = volumes.reduce((s, v) => s + v.n_offers, 0)
  const internships = volumes.reduce((s, v) => s + v.n_internships, 0)
  const firstMonth = volumes.map((v) => v.month).sort()[0]

  const byRole = new Map<string, number>()
  for (const v of volumes) {
    if (!isCatchAll(v.role_family)) {
      byRole.set(v.role_family, (byRole.get(v.role_family) ?? 0) + v.n_offers)
    }
  }
  const [topRole, topCount] = [...byRole.entries()].sort((a, b) => b[1] - a[1])[0] ?? ['—', 0]

  const ai = salaries.find((s) => s.role_family === 'AI Engineer' && s.pay_type === 'annual_salary')

  return [
    {
      label: 'Offres analysées',
      value: formatCount(total),
      hint: firstMonth ? `depuis ${formatMonth(firstMonth)}` : '',
      icon: FileSearch,
      tone: 'violet',
    },
    {
      label: 'Salaire médian AI Engineer',
      value: ai ? formatEuros(ai.median) : '—',
      hint: ai ? `brut annuel, ${formatCount(ai.n_offers)} offres` : 'pas encore assez d’offres',
      icon: Wallet,
      tone: 'teal',
    },
    {
      label: 'Métier le plus recherché',
      value: topRole,
      hint: `${formatCount(topCount)} offres`,
      icon: Briefcase,
      tone: 'amber',
      isText: true,
    },
    {
      label: 'Part de stages',
      value: total ? `${Math.round((internships / total) * 100)} %` : '—',
      hint: `${formatCount(internships)} stages sur ${formatCount(total)} offres`,
      icon: GraduationCap,
      tone: 'rose',
      ratio: total ? internships / total : undefined,
    },
  ]
}

export function Kpis({
  salaries,
  volumes,
}: {
  salaries: SalaryByRole[]
  volumes: OffersByRoleMonth[]
}) {
  return (
    <ul className="kpis">
      {computeKpis(salaries, volumes).map(({ label, value, hint, icon: Icon, tone, isText, ratio }) => (
        <li key={label} className="card kpi">
          {ratio === undefined ? (
            <span className={`kpi-icon tone-${tone}`} aria-hidden="true">
              <Icon size={20} strokeWidth={1.8} />
            </span>
          ) : (
            <Ring ratio={ratio} />
          )}
          <span className="kpi-label">{label}</span>
          <span className={isText ? 'kpi-value is-text' : 'kpi-value'}>{value}</span>
          <span className="kpi-hint">{hint}</span>
        </li>
      ))}
    </ul>
  )
}
