import { ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'

import '../skills.css'
import { formatCount, formatPercent } from '../format'
import { useI18n } from '../i18n/context'
import { fetchRoadmap, fetchSkillRoles, type Roadmap } from '../skillsApi'

// Même règle que la page Compétences : « Autre data/IA » n'est pas un métier à viser.
const HIDDEN_ROLES = new Set(['Autre data/IA'])
const TOP = 5


/**
 * Tableau de bord : les 5 compétences les plus citées pour un métier, et un lien vers la roadmap.
 * Charge ses propres données : si /skills ne répond pas, seule cette carte le signale.
 */
export function SkillsCard() {
  const { t, skill } = useI18n()
  const c = t.skillsCard
  const [roles, setRoles] = useState<string[]>([])
  const [role, setRole] = useState<string | null>(null)
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    fetchSkillRoles().then(
      (all) => {
        const visible = all.map((r) => r.role_family).filter((r) => !HIDDEN_ROLES.has(r))
        setRoles(visible)
        setRole(visible[0] ?? null)
      },
      () => setFailed(true),
    )
  }, [])

  useEffect(() => {
    if (!role) return
    const controller = new AbortController()
    fetchRoadmap(role, controller.signal).then(setRoadmap, (e) => {
      if (e.name !== 'AbortError') setFailed(true)
    })
    return () => controller.abort()
  }, [role])

  const shown = roadmap?.role_family === role ? roadmap : null
  const top = (shown?.steps.flatMap((s) => s.skills) ?? [])
    .sort((a, b) => b.n_offers - a.n_offers)
    .slice(0, TOP)
  const max = Math.max(...top.map((s) => s.n_offers), 1)

  return (
    <section id="skills" className="card skills-card" aria-labelledby="skills-title">
      <div className="card-head">
        <div>
          <h2 id="skills-title" className="card-title">
            {c.title}
          </h2>
          <p className="card-sub">
            {shown ? c.subFor(formatCount(shown.n_offers_with_skills), shown.role_family) : c.sub}
          </p>
        </div>
      </div>

      {failed && <p className="notice">{c.unavailable}</p>}

      {roles.length > 0 && (
        <div className="skills-card-roles" role="group" aria-label={c.roleGroup}>
          {roles.map((r) => (
            <button key={r} type="button" aria-pressed={r === role} onClick={() => setRole(r)}>
              {r}
            </button>
          ))}
        </div>
      )}

      {top.length > 0 && (
        <ol className="bars">
          {top.map((s) => (
            <li key={s.skill} className="bar-row">
              <span className="bar-role">{skill(s.skill)}</span>
              <span className="bar-total">{formatPercent(s.share)}</span>
              <span className="bar-track" aria-hidden="true">
                <span className="bar" style={{ width: `${(s.n_offers / max) * 100}%` }}>
                  <span className="seg seg-jobs" style={{ flexGrow: 1 }} />
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}

      {role && (
        <a className="skills-card-link" href={`/competences?role=${encodeURIComponent(role)}`}>
          {c.cta(role)}
          <ArrowRight size={15} className="flip-rtl" aria-hidden="true" />
        </a>
      )}
    </section>
  )
}
