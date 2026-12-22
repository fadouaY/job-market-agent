import type { OffersByRoleMonth } from '../api'
import { formatCount, isCatchAll } from '../format'
import { useI18n } from '../i18n/context'

const SEGMENTS = [{ key: 'jobs' }, { key: 'internships' }, { key: 'apprenticeships' }] as const

type Totals = Record<(typeof SEGMENTS)[number]['key'], number> & { role: string; total: number }

/**
 * Qui recrute : volume d'offres par métier, découpé en emplois, stages et alternances.
 * Les mois sont additionnés : la collecte est encore trop récente pour comparer les mois entre eux.
 */
export function VolumeBars({ rows }: { rows: OffersByRoleMonth[] }) {
  const { t, role } = useI18n()
  const byRole = new Map<string, Totals>()
  for (const r of rows) {
    const t = byRole.get(r.role_family) ?? {
      role: r.role_family,
      total: 0,
      jobs: 0,
      internships: 0,
      apprenticeships: 0,
    }
    t.total += r.n_offers
    t.jobs += r.n_jobs
    t.internships += r.n_internships
    t.apprenticeships += r.n_apprenticeships
    byRole.set(r.role_family, t)
  }
  const data = [...byRole.values()].sort(
    (a, b) => Number(isCatchAll(a.role)) - Number(isCatchAll(b.role)) || b.total - a.total,
  )
  const max = Math.max(...data.map((d) => d.total))

  return (
    <figure className="volumes">
      <ul className="legend" aria-label={t.volumes.legend}>
        {SEGMENTS.map((s) => (
          <li key={s.key}>
            <span className={`swatch seg-${s.key}`} aria-hidden="true" />
            {t.volumes[s.key]}
          </li>
        ))}
      </ul>

      <ol className="bars">
        {data.map((d) => (
          <li key={d.role} className="bar-row">
            <span className="bar-role">{role(d.role)}</span>
            <span className="bar-track" aria-hidden="true">
              <span className="bar" style={{ width: `${(d.total / max) * 100}%` }}>
                {SEGMENTS.map((s) => (
                  <span
                    key={s.key}
                    className={`seg seg-${s.key}`}
                    style={{ flexGrow: d[s.key] }}
                  />
                ))}
              </span>
            </span>
            <span className="bar-total">
              {formatCount(d.total)}
              <span className="sr-only">
                {t.volumes.detail(
                  formatCount(d.jobs),
                  formatCount(d.internships),
                  formatCount(d.apprenticeships),
                )}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  )
}
