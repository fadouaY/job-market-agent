import { Briefcase, FileSearch, GraduationCap, Wallet, type LucideIcon } from 'lucide-react'

import type { OffersByRoleMonth, SalaryByRole } from '../api'
import { formatCount, formatEuros, formatMonth, formatPercent, isCatchAll } from '../format'
import { useI18n, type I18n } from '../i18n/context'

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
function computeKpis(
  salaries: SalaryByRole[],
  volumes: OffersByRoleMonth[],
  { t, role }: I18n,
): Kpi[] {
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
      label: t.kpi.offers,
      value: formatCount(total),
      hint: firstMonth ? t.kpi.offersHint(formatMonth(firstMonth)) : '',
      icon: FileSearch,
      tone: 'violet',
    },
    {
      label: t.kpi.aiSalary,
      value: ai ? formatEuros(ai.median) : '—',
      hint: ai ? t.kpi.aiSalaryHint(formatCount(ai.n_offers)) : t.kpi.notEnough,
      icon: Wallet,
      tone: 'teal',
    },
    {
      label: t.kpi.topRole,
      value: role(topRole),
      hint: t.kpi.topRoleHint(formatCount(topCount)),
      icon: Briefcase,
      tone: 'amber',
      isText: true,
    },
    {
      label: t.kpi.internShare,
      value: total ? formatPercent(internships / total) : '—',
      hint: t.kpi.internHint(formatCount(internships), formatCount(total)),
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
  const i18n = useI18n()
  return (
    <ul className="kpis">
      {computeKpis(salaries, volumes, i18n).map(({ label, value, hint, icon: Icon, tone, isText, ratio }) => (
        <li key={label} className="card kpi">
          {ratio === undefined ? (
            <span className={`kpi-icon tone-${tone}`} aria-hidden="true">
              <Icon size={17} strokeWidth={1.6} />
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
