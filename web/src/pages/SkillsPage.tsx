import { AlertTriangle, Check, Info } from 'lucide-react'
import { useEffect, useState } from 'react'

import '../skills.css'
import {
  fetchRoadmap,
  fetchSkillRoles,
  readKnownSkills,
  writeKnownSkills,
  type RoleSummary,
  type Roadmap,
} from '../skillsApi'

// « Autre data/IA » regroupe des postes variés (chef de projet, consultant…) : pas un métier à viser.
const HIDDEN_ROLES = new Set(['Autre data/IA'])

const STEP_HINT: Record<number, string> = {
  1: 'Les fondations, utiles à tous les métiers de la data.',
  2: 'Les outils qui reviennent le plus dans les annonces de ce métier.',
  3: 'Des spécialisations, moins citées : à ajouter une fois le cœur acquis.',
}

const count = new Intl.NumberFormat('fr-FR')
const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 })

// Le métier vit dans l'adresse (?role=...) : une roadmap se partage par un lien.
const readRole = () => new URLSearchParams(window.location.search).get('role')

export function SkillsPage() {
  const [roles, setRoles] = useState<RoleSummary[] | null>(null)
  const [role, setRole] = useState<string | null>(readRole)
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null)
  const [known, setKnown] = useState<Set<string>>(readKnownSkills)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    fetchSkillRoles().then(
      (all) => {
        const visible = all.filter((r) => !HIDDEN_ROLES.has(r.role_family))
        setRoles(visible)
        setRole((current) =>
          current && visible.some((r) => r.role_family === current)
            ? current
            : (visible[0]?.role_family ?? null),
        )
      },
      () => setFailed(true),
    )
  }, [])

  useEffect(() => {
    if (!role) return
    window.history.replaceState(null, '', `?role=${encodeURIComponent(role)}`)
    const controller = new AbortController()
    fetchRoadmap(role, controller.signal).then(
      (r) => {
        setRoadmap(r)
        setFailed(false)
      },
      (e) => e.name !== 'AbortError' && setFailed(true),
    )
    return () => controller.abort()
  }, [role])

  const toggle = (skill: string) =>
    setKnown((prev) => {
      const next = new Set(prev)
      if (next.has(skill)) next.delete(skill)
      else next.add(skill)
      writeKnownSkills(next)
      return next
    })

  const shown = roadmap?.role_family === role ? roadmap : null
  const allSkills = shown?.steps.flatMap((s) => s.skills) ?? []
  const nKnown = allSkills.filter((s) => known.has(s.skill)).length
  // Une seule échelle pour toute la roadmap : les barres se comparent d'une étape à l'autre.
  const max = Math.max(...allSkills.map((s) => s.share), 0)

  return (
    <>
      <header className="topbar">
        <div>
          <h1>Compétences à apprendre</h1>
          <p className="subtitle">
            Choisissez un métier : la roadmap vient des compétences citées dans les vraies
            annonces.
          </p>
        </div>
      </header>

      {failed && (
        <p className="card notice" role="alert">
          Impossible de joindre l'API. Lancez-la avec <code>uv run jm api</code>, puis rechargez
          la page.
        </p>
      )}

      {roles && (
        <div className="role-pills" role="group" aria-label="Métier visé">
          {roles.map((r) => (
            <button
              key={r.role_family}
              type="button"
              aria-pressed={r.role_family === role}
              onClick={() => setRole(r.role_family)}
            >
              {r.role_family}
            </button>
          ))}
        </div>
      )}

      {shown && (
        <>
          <section className="card roadmap-summary" aria-live="polite">
            <p>
              <strong>{count.format(shown.n_offers_with_skills)}</strong> annonces{' '}
              {shown.role_family} citent au moins une compétence, sur{' '}
              {count.format(shown.n_offers)} collectées. Les parts ci-dessous sont calculées sur
              ces {count.format(shown.n_offers_with_skills)} annonces.
            </p>
            {allSkills.length > 0 && (
              <div className="progress">
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={allSkills.length}
                  aria-valuenow={nKnown}
                  aria-label="Compétences déjà acquises"
                >
                  <span style={{ width: `${(100 * nKnown) / allSkills.length}%` }} />
                </div>
                <p>
                  {nKnown} sur {allSkills.length} déjà acquises
                  {nKnown < allSkills.length
                    ? ` : il en reste ${allSkills.length - nKnown} à apprendre.`
                    : '. Bravo !'}
                </p>
              </div>
            )}
            {shown.is_small_sample && (
              <p className="small-sample">
                <AlertTriangle size={16} aria-hidden="true" />
                Moins de 20 annonces avec compétences : ces chiffres sont fragiles.
              </p>
            )}
          </section>

          <ol className="roadmap">
            {shown.steps.map((step) => {
              return (
                <li key={step.level} className={`card step step-${step.level}`}>
                  <div className="step-head">
                    <span className="step-number" aria-hidden="true">
                      {step.level}
                    </span>
                    <div>
                      <h2 className="card-title">{step.label}</h2>
                      <p className="card-sub">{STEP_HINT[step.level]}</p>
                    </div>
                  </div>

                  {step.skills.length === 0 ? (
                    <p className="empty">
                      Aucune compétence de cette étape n'est citée dans au moins{' '}
                      {shown.min_offers} annonces de ce métier.
                    </p>
                  ) : (
                    <ul className="skills">
                      {step.skills.map((s) => {
                        const isKnown = known.has(s.skill)
                        return (
                          <li key={s.skill} className={isKnown ? 'skill is-known' : 'skill'}>
                            <label>
                              <input
                                type="checkbox"
                                checked={isKnown}
                                onChange={() => toggle(s.skill)}
                              />
                              <span className="skill-box" aria-hidden="true">
                                <Check size={13} strokeWidth={3} />
                              </span>
                              <span className="skill-name">{s.skill}</span>
                            </label>
                            <div className="skill-bar" aria-hidden="true">
                              <span style={{ width: `${(100 * s.share) / (max || 1)}%` }} />
                            </div>
                            <p className="skill-figures">
                              {percent.format(s.share)} · {count.format(s.n_offers)} annonces ·{' '}
                              {s.category}
                            </p>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </li>
              )
            })}
          </ol>

          <aside className="card limits">
            <h2 className="card-title">
              <Info size={18} aria-hidden="true" />
              Comment lire cette roadmap
            </h2>
            <ul>
              <li>
                Adzuna ne fournit que les 500 premiers caractères de chaque annonce, souvent la
                présentation de l'entreprise. On compte ce qui y est cité, pas tout ce qui est
                demandé.
              </li>
              <li>
                Les compétences sont repérées dans le titre et la description par une liste de
                mots-clés. Une compétence absente de la liste n'apparaît pas.
              </li>
              <li>
                Une annonce republiée plusieurs fois compte une seule fois. Les compétences
                citées dans moins de {shown.min_offers} annonces sont masquées.
              </li>
              <li>
                L'ordre des étapes est un choix pédagogique, pas un résultat statistique. Les
                annonces disent quoi apprendre ; l'ordre dit par où commencer.
              </li>
              <li>Adzuna ne couvre pas tout le marché : c'est un échantillon, pas un recensement.</li>
            </ul>
          </aside>
        </>
      )}
    </>
  )
}
