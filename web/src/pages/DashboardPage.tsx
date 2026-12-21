import { CalendarDays, Map as MapIcon, MapPin, Sparkles, TrendingUp } from 'lucide-react'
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
import { SoonCard } from '../components/SoonCard'
import { VolumeBars } from '../components/VolumeBars'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; salaries: SalaryByRole[]; volumes: OffersByRoleMonth[] }

const PAY_TYPES: { value: PayType; label: string }[] = [
  { value: 'annual_salary', label: 'Annuel brut' },
  { value: 'daily_rate', label: 'TJM freelance' },
]

const today = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

export function DashboardPage() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [payType, setPayType] = useState<PayType>('annual_salary')

  useEffect(() => {
    Promise.all([fetchSalaries(), fetchOffersByRole()])
      .then(([salaries, volumes]) => setState({ status: 'ready', salaries, volumes }))
      .catch(() => setState({ status: 'error' }))
  }, [])

  return (
    <>
    <header className="topbar">
      <div>
        <h1>Le marché de l'IA et de la data</h1>
        <p className="subtitle">Salaires et recrutements, relevés chaque jour sur les offres françaises.</p>
      </div>
      <div className="topbar-chips">
        <span className="chip">
          <MapPin size={16} aria-hidden="true" />
          France
        </span>
        <span className="chip">
          <CalendarDays size={16} aria-hidden="true" />
          {today}
        </span>
      </div>
    </header>

    {state.status === 'loading' && <p className="card notice">Chargement des relevés…</p>}
    {state.status === 'error' && (
      <p className="card notice">
        L'API ne répond pas. Lance <code>uv run jm api</code> à la racine du projet, puis
        recharge la page.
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
                  Salaires par métier
                </h2>
                <p className="card-sub">
                  La bande couvre la moitié des offres, le trait marque la médiane. Hors
                  stages et alternances.
                </p>
              </div>
              <div className="switch" role="group" aria-label="Type de rémunération">
                {PAY_TYPES.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    aria-pressed={payType === p.value}
                    onClick={() => setPayType(p.value)}
                  >
                    {p.label}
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
                  Qui recrute
                </h2>
                <p className="card-sub">Offres par métier depuis le début des relevés.</p>
              </div>
            </div>
            <VolumeBars rows={state.volumes} />
          </section>

          <SoonCard id="trend" title="Tendance des offres" icon={TrendingUp}>
            Le nombre d'offres publiées chaque jour sur les 30 derniers jours, par métier.
          </SoonCard>
          <SoonCard id="regions" title="Carte des régions" icon={MapIcon}>
            Où se trouvent les offres en France, région par région.
          </SoonCard>
          <SoonCard id="skills" title="Compétences demandées" icon={Sparkles}>
            Les outils et compétences les plus cités dans les offres, extraits par un modèle de
            langage.
          </SoonCard>
        </div>
      </>
    )}
    </>
  )
}
