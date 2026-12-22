import { Building2, Clock, ExternalLink, MapPin } from 'lucide-react'

import type { Offer } from '../api'
import { formatAge, formatSalary, initials } from '../format'
import { useI18n } from '../i18n/context'

// Une teinte pastel par métier : la couleur de la carte dit de quel métier il s'agit.
const ROLE_TONE: Record<string, string> = {
  'AI Engineer': 'lavender',
  'ML Engineer': 'peach',
  'Data Engineer': 'sky',
  'Data Scientist': 'rose',
  'Data Analyst': 'mint',
}

export function OfferCard({ offer }: { offer: Offer }) {
  const { t, role } = useI18n()
  const salary = formatSalary(offer.salary_min, offer.salary_max, offer.salary_unit)
  const tone = ROLE_TONE[offer.role_family] ?? 'stone'
  const tags = [
    role(offer.role_family),
    offer.kind !== 'job' && t.kinds[offer.kind],
    offer.contract_type && t.contracts[offer.contract_type],
  ].filter(Boolean) as string[]

  return (
    <article className={`offer tone-card-${tone}`}>
      <p className="offer-salary">
        {salary && offer.salary_unit ? (
          <>
            <bdi>{salary}</bdi> <span>{t.units[offer.salary_unit]}</span>
          </>
        ) : (
          <span className="offer-salary-none">{t.offer.salaryNone}</span>
        )}
      </p>

      <div className="offer-head">
        <div>
          <h3 className="offer-title" title={offer.title} dir="auto">
            {offer.title}
          </h3>
          <p className="offer-company" dir="auto">
            {/* Adzuna laisse le nom vide pour les annonces anonymes (environ 1 sur 100) */}
            {offer.company ?? t.offer.companyNone}
          </p>
        </div>
        <span className="offer-logo" aria-hidden="true">
          {offer.company ? initials(offer.company) : <Building2 size={16} strokeWidth={1.6} />}
        </span>
      </div>

      <ul className="offer-meta">
        <li>
          <MapPin size={13} aria-hidden="true" />
          {offer.location ?? offer.region ?? 'France'}
        </li>
        <li>
          <Clock size={13} aria-hidden="true" />
          {t.offer.published(formatAge(offer.published_at))}
        </li>
      </ul>

      <ul className="offer-tags" aria-label={t.offer.tags}>
        {tags.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>

      <a className="offer-cta" href={offer.url} target="_blank" rel="noopener noreferrer">
        {t.offer.cta}
        <ExternalLink size={14} aria-hidden="true" />
        <span className="sr-only">
          {' '}
          {offer.title} ({t.offer.opensOn})
        </span>
      </a>
    </article>
  )
}
