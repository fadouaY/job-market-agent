import { CalendarDays, Map as MapIcon, MapPin, TrendingUp } from 'lucide-react'
import { useEffect, useState } from 'react'

import {
  fetchOffersByRole,
  fetchSalaries,
  type OffersByRoleMonth,
  type PayType,
  type SalaryByRole,
} from '../api'
import { Kpis } from '../components/Kpis'
import { SalarySpectrum } from '../components/SalarySpectrum'
import { SkillsCard } from '../components/SkillsCard'
import { SoonCard } from '../components/SoonCard'
import { VolumeBars } from '../components/VolumeBars'
import { formatDate } from '../format'
import { useI18n } from '../i18n/context'

// La date du jour, fixée au chargement de la page.
const TODAY = new Date()

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; salaries: SalaryByRole[]; volumes: OffersByRoleMonth[] }

const PAY_TYPES = [
  { value: 'annual_salary', label: 'payAnnual' },
  { value: 'daily_rate', label: 'payDaily' },
] as const satisfies readonly { value: PayType; label: string }[]

export function DashboardPage() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [payType, setPayType] = useState<PayType>('annual_salary')
  const { t } = useI18n()
  const d = t.dashboard

  useEffect(() => {
    Promise.all([fetchSalaries(), fetchOffersByRole()])
      .then(([salaries, volumes]) => setState({ status: 'ready', salaries, volumes }))
      .catch(() => setState({ status: 'error' }))
  }, [])

  return (
    <>
    <header className="topbar">
      <div>
        <h1>{d.title}</h1>
        <p className="subtitle">{d.subtitle}</p>
      </div>
      <div className="topbar-chips">
        <span className="chip">
          <MapPin size={14} aria-hidden="true" />
          {d.country}
        </span>
        <span className="chip">
          <CalendarDays size={14} aria-hidden="true" />
          {formatDate(TODAY)}
        </span>
      </div>
    </header>

    {state.status === 'loading' && <p className="card notice">{t.loading}</p>}
    {state.status === 'error' && (
      <p className="card notice" role="alert">
        {t.apiDown}
      </p>
    )}

    {state.status === 'ready' && (
      <>
        <Kpis salaries={state.salaries} volumes={state.volumes} />

        <div className="grid">
          <section id="salaries" className="card span-2" aria-labelledby="salaries-title">
            <div className="card-head">
              <div>
                <h2 id="salaries-title" className="card-title">
                  {d.salariesTitle}
                </h2>
                <p className="card-sub">{d.salariesSub}</p>
              </div>
              <div className="switch" role="group" aria-label={d.payGroup}>
                {PAY_TYPES.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    aria-pressed={payType === p.value}
                    onClick={() => setPayType(p.value)}
                  >
                    {d[p.label]}
                  </button>
                ))}
              </div>
            </div>
            <SalarySpectrum key={payType} rows={state.salaries} payType={payType} />
          </section>

          <section id="hiring" className="card" aria-labelledby="hiring-title">
            <div className="card-head">
              <div>
                <h2 id="hiring-title" className="card-title">
                  {d.hiringTitle}
                </h2>
                <p className="card-sub">{d.hiringSub}</p>
              </div>
            </div>
            <VolumeBars rows={state.volumes} />
          </section>

          <SoonCard id="trend" title={d.trendTitle} icon={TrendingUp}>
            {d.trendText}
          </SoonCard>
          <SoonCard id="regions" title={d.regionsTitle} icon={MapIcon}>
            {d.regionsText}
          </SoonCard>
          <SkillsCard />
        </div>
      </>
    )}
    </>
  )
}
