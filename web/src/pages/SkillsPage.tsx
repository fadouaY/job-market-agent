import { AlertTriangle, Check, Info } from 'lucide-react'
import { useEffect, useState } from 'react'

import '../skills.css'
import { formatCount, formatPercent } from '../format'
import { useI18n } from '../i18n/context'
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


// Le métier vit dans l'adresse (?role=...) : une roadmap se partage par un lien.
const readRole = () => new URLSearchParams(window.location.search).get('role')

export function SkillsPage() {
  const { t, skill, category } = useI18n()
  const k = t.skills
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
          <h1>{k.title}</h1>
          <p className="subtitle">{k.subtitle}</p>
        </div>
      </header>

      {failed && (
        <p className="card notice" role="alert">
          {t.apiDown}
        </p>
      )}

      {roles && (
        <div className="role-pills" role="group" aria-label={k.roleGroup}>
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
              {k.summary(
                <strong>{formatCount(shown.n_offers_with_skills)}</strong>,
                shown.role_family,
                formatCount(shown.n_offers),
              )}
            </p>
            {allSkills.length > 0 && (
              <div className="progress">
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={allSkills.length}
                  aria-valuenow={nKnown}
                  aria-label={k.progressLabel}
                >
                  <span style={{ width: `${(100 * nKnown) / allSkills.length}%` }} />
                </div>
                <p>{k.progress(nKnown, allSkills.length)}</p>
              </div>
            )}
            {shown.is_small_sample && (
              <p className="small-sample">
                <AlertTriangle size={15} aria-hidden="true" />
                {k.smallSample}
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
                      <h2 className="card-title">{k.steps[step.level] ?? step.label}</h2>
                      <p className="card-sub">{k.stepHints[step.level]}</p>
                    </div>
                  </div>

                  {step.skills.length === 0 ? (
                    <p className="empty">{k.emptyStep(shown.min_offers)}</p>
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
                              <span className="skill-name">{skill(s.skill)}</span>
                            </label>
                            <div className="skill-bar" aria-hidden="true">
                              <span style={{ width: `${(100 * s.share) / (max || 1)}%` }} />
                            </div>
                            <p className="skill-figures">
                              {k.figures(
                                formatPercent(s.share),
                                formatCount(s.n_offers),
                                category(s.category),
                              )}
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
              <Info size={16} aria-hidden="true" />
              {k.limitsTitle}
            </h2>
            <ul>
              {k.limits(shown.min_offers).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </aside>
        </>
      )}
    </>
  )
}
