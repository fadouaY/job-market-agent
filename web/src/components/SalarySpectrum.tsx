import type { PayType, SalaryByRole } from '../api'
import { formatCount, formatEuroRange, formatEuros, isCatchAll } from '../format'
import { useI18n } from '../i18n/context'

interface Props {
  rows: SalaryByRole[]
  payType: PayType
}

// Pas de graduation de l'axe : 10 000 € pour un salaire annuel, 100 € pour un tarif journalier.
const STEP: Record<PayType, number> = { annual_salary: 10_000, daily_rate: 100 }

/**
 * Spectre des salaires : pour chaque métier, une bande couvre la moitié centrale des offres
 * (du 1er au 3e quartile) et un trait marque la médiane. Tous les métiers partagent le même axe,
 * ce qui permet de les comparer d'un coup d'œil.
 */
export function SalarySpectrum({ rows, payType }: Props) {
  const { t, role } = useI18n()
  const data = rows
    .filter((r) => r.pay_type === payType)
    .sort((a, b) => Number(isCatchAll(a.role_family)) - Number(isCatchAll(b.role_family)) || b.median - a.median)

  if (data.length === 0) {
    return <p className="empty">{t.spectrum.empty}</p>
  }

  const step = STEP[payType]
  const min = Math.floor(Math.min(...data.map((r) => r.p25)) / step) * step
  const max = Math.ceil(Math.max(...data.map((r) => r.p75)) / step) * step
  const pct = (value: number) => ((value - min) / (max - min)) * 100
  const ticks = Array.from({ length: (max - min) / step + 1 }, (_, i) => min + i * step)
  const short = payType === 'annual_salary'

  return (
    <figure className="spectrum">
      <ol className="spectrum-rows">
        {data.map((r, i) => (
          <li
            key={r.role_family}
            className={r.is_small_sample ? 'spectrum-row is-small' : 'spectrum-row'}
            style={{ '--i': i } as React.CSSProperties}
          >
            <div className="role">
              <span className="role-name">{role(r.role_family)}</span>
              <span className="role-count">
                {t.spectrum.offers(formatCount(r.n_offers))}
                {r.is_small_sample && t.spectrum.smallSample}
              </span>
            </div>

            <div className="track" aria-hidden="true">
              <span
                className="band"
                style={{
                  insetInlineStart: `${pct(r.p25)}%`,
                  width: `${pct(r.p75) - pct(r.p25)}%`,
                  transformOrigin: `${((r.median - r.p25) / (r.p75 - r.p25 || 1)) * 100}% 50%`,
                }}
              />
              <span className="median" style={{ insetInlineStart: `${pct(r.median)}%` }} />
            </div>

            <div className="reading">
              <span className="reading-median">{formatEuros(r.median)}</span>
              <span className="reading-range">
                {formatEuroRange(r.p25, r.p75, short)}
              </span>
            </div>
          </li>
        ))}
      </ol>

      <div className="axis" aria-hidden="true">
        <div className="axis-ticks">
          {ticks.map((t) => (
            <span key={t} style={{ insetInlineStart: `${pct(t)}%` }}>
              {formatEuros(t, short)}
            </span>
          ))}
        </div>
      </div>
    </figure>
  )
}
