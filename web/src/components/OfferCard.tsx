import { Building2, Clock, ExternalLink, MapPin } from 'lucide-react'

import type { Offer } from '../api'
import { formatAge, formatSalary, initials } from '../format'

// Une teinte pastel par métier : la couleur de la carte dit de quel métier il s'agit.
const ROLE_TONE: Record<string, string> = {
  'AI Engineer': 'lavender',
  'ML Engineer': 'peach',
  'Data Engineer': 'sky',
  'Data Scientist': 'rose',
  'Data Analyst': 'mint',
}

const CONTRACT_LABEL = { permanent: 'CDI', contract: 'CDD ou mission' } as const
const KIND_LABEL = { internship: 'Stage', apprenticeship: 'Alternance', job: null } as const

export function OfferCard({ offer }: { offer: Offer }) {
  const salary = formatSalary(offer.salary_min, offer.salary_max, offer.salary_unit)
  const tone = ROLE_TONE[offer.role_family] ?? 'stone'
  const tags = [
    offer.role_family,
    KIND_LABEL[offer.kind],
    offer.contract_type && CONTRACT_LABEL[offer.contract_type],
  ].filter(Boolean) as string[]

  return (
    <article className={`offer tone-card-${tone}`}>
      <p className="offer-salary">
        {salary ? (
          <>
            {salary.amount} <span>{salary.unit}</span>
          </>
        ) : (
          <span className="offer-salary-none">Salaire non indiqué</span>
        )}
      </p>

      <div className="offer-head">
        <div>
          <h3 className="offer-title" title={offer.title}>
            {offer.title}
          </h3>
          <p className="offer-company">
            {/* Adzuna laisse le nom vide pour les annonces anonymes (environ 1 sur 100) */}
            {offer.company ?? 'Entreprise non communiquée'}
          </p>
        </div>
        <span className="offer-logo" aria-hidden="true">
          {offer.company ? initials(offer.company) : <Building2 size={18} strokeWidth={1.8} />}
        </span>
      </div>

      <ul className="offer-meta">
        <li>
          <MapPin size={15} aria-hidden="true" />
          {offer.location ?? offer.region ?? 'France'}
        </li>
        <li>
          <Clock size={15} aria-hidden="true" />
          Publiée {formatAge(offer.published_at)}
        </li>
      </ul>

      <ul className="offer-tags" aria-label="Caractéristiques">
        {tags.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>

      <a className="offer-cta" href={offer.url} target="_blank" rel="noopener noreferrer">
        Voir l'offre
        <ExternalLink size={15} aria-hidden="true" />
        <span className="sr-only"> {offer.title} (s'ouvre sur Adzuna)</span>
      </a>
    </article>
  )
}
