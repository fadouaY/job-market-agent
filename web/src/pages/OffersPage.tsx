import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, Wallet, X } from 'lucide-react'
import { Fragment, useEffect, useState } from 'react'

import {
  fetchFacets,
  fetchOffers,
  type OfferFacets,
  type OfferFilters,
  type OffersPage as Page,
} from '../api'
import { OfferCard } from '../components/OfferCard'
import { OfferFiltersPanel } from '../components/OfferFiltersPanel'
import { DATE_LABEL, formatCount, formatEuros } from '../format'

const PAGE_SIZE = 24

// Les filtres vivent dans l'adresse (?role=...&page=2) : une recherche se partage par un lien.
function readFilters(): OfferFilters {
  const p = new URLSearchParams(window.location.search)
  const num = (k: string) => (p.get(k) ? Number(p.get(k)) : undefined)
  return {
    role: p.get('role') ?? undefined,
    kind: (p.get('kind') as OfferFilters['kind']) ?? undefined,
    contract: (p.get('contract') as OfferFilters['contract']) ?? undefined,
    salary_min: num('salary_min'),
    salary_max: num('salary_max'),
    q: p.get('q') ?? undefined,
    days: num('days'),
    page: num('page'),
  }
}

function writeFilters(filters: OfferFilters) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(filters)) if (v !== undefined && v !== '') p.set(k, String(v))
  const query = p.toString()
  window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname)
}

const KIND_LABEL = { job: 'Emploi', internship: 'Stage', apprenticeship: 'Alternance' }
const CONTRACT_LABEL = { permanent: 'CDI', contract: 'CDD ou mission' }

export function OffersPage() {
  const [filters, setFilters] = useState<OfferFilters>(readFilters)
  const [search, setSearch] = useState(filters.q ?? '')
  const [facets, setFacets] = useState<OfferFacets | null>(null)
  const [page, setPage] = useState<Page | null>(null)
  const [failed, setFailed] = useState(false)
  const [showFilters, setShowFilters] = useState(false)

  const update = (patch: Partial<OfferFilters>) =>
    setFilters((f) => ({ ...f, ...patch, page: 'page' in patch ? patch.page : undefined }))

  useEffect(() => {
    fetchFacets().then(setFacets, () => setFailed(true))
  }, [])

  // La recherche part 300 ms après la dernière frappe, pas à chaque lettre.
  useEffect(() => {
    const t = setTimeout(() => {
      if ((filters.q ?? '') !== search) update({ q: search || undefined })
    }, 300)
    return () => clearTimeout(t)
  }, [search, filters.q])

  useEffect(() => {
    writeFilters(filters)
    const controller = new AbortController()
    fetchOffers({ ...filters }, controller.signal).then(
      (p) => {
        setPage(p)
        setFailed(false)
      },
      (e) => e.name !== 'AbortError' && setFailed(true),
    )
    return () => controller.abort()
  }, [filters])

  const chips = [
    filters.days && { key: 'days', label: DATE_LABEL[filters.days] ?? `${filters.days} jours` },
    filters.role && { key: 'role', label: filters.role },
    filters.kind && { key: 'kind', label: KIND_LABEL[filters.kind] },
    filters.contract && { key: 'contract', label: CONTRACT_LABEL[filters.contract] },
    filters.salary_min && { key: 'salary_min', label: `Dès ${formatEuros(filters.salary_min, true)}` },
    filters.salary_max && {
      key: 'salary_max',
      label: `Jusqu'à ${formatEuros(filters.salary_max, true)}`,
    },
  ].filter(Boolean) as { key: keyof OfferFilters; label: string }[]

  const current = page?.page ?? 1
  const pages = page ? Math.max(1, Math.ceil(page.total / PAGE_SIZE)) : 1
  const reset = () => {
    setSearch('')
    setFilters({})
  }

  return (
    <>
      <header className="topbar">
        <div>
          <h1>Offres d'emploi</h1>
          <p className="subtitle">
            {page
              ? `${formatCount(page.total)} offres data et IA, les plus récentes d'abord.`
              : 'Les offres data et IA, les plus récentes d’abord.'}
          </p>
        </div>
      </header>

      <div className="offers-toolbar">
        <label className="search">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Rechercher</span>
          <input
            type="search"
            placeholder="Poste ou entreprise : Spark, LLM, Thales…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="filters-toggle"
          aria-expanded={showFilters}
          onClick={() => setShowFilters((s) => !s)}
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          Filtres{chips.length > 0 && ` (${chips.length})`}
        </button>
        {chips.map((c) => (
          <button
            key={c.key}
            type="button"
            className="filter-chip"
            onClick={() => update({ [c.key]: undefined })}
          >
            {c.label}
            <X size={14} aria-hidden="true" />
            <span className="sr-only">Retirer ce filtre</span>
          </button>
        ))}
      </div>

      <div className={showFilters ? 'offers-layout filters-open' : 'offers-layout'}>
        {facets && (
          <OfferFiltersPanel facets={facets} filters={filters} onChange={update} onReset={reset} />
        )}

        <section aria-label="Liste des offres" aria-busy={!page}>
          {failed && (
            <p className="card notice">
              L'API ne répond pas. Lance <code>uv run jm api</code> à la racine du projet, puis
              recharge la page.
            </p>
          )}

          {page && page.items.length === 0 && (
            <div className="card notice">
              <p>Aucune offre ne correspond à ces filtres.</p>
              <button type="button" className="link-button" onClick={reset}>
                Effacer les filtres
              </button>
            </div>
          )}

          <div className="offers-grid">
            {page?.items.map((offer, i) => (
              <Fragment key={offer.offer_key}>
                {i === 1 && current === 1 && <PromoCard />}
                <OfferCard offer={offer} />
              </Fragment>
            ))}
          </div>

          {page && page.total > PAGE_SIZE && (
            <nav className="pager" aria-label="Pages">
              <button
                type="button"
                disabled={current <= 1}
                onClick={() => update({ page: current - 1 })}
              >
                <ChevronLeft size={16} aria-hidden="true" />
                Précédente
              </button>
              <span>
                Page {current} sur {formatCount(pages)}
              </span>
              <button
                type="button"
                disabled={current >= pages}
                onClick={() => update({ page: current + 1 })}
              >
                Suivante
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </nav>
          )}

          <p className="attribution">
            Offres fournies par{' '}
            <a href="https://www.adzuna.fr" target="_blank" rel="noopener noreferrer">
              Adzuna
            </a>
            . Chaque bouton ouvre l'annonce d'origine.
          </p>
        </section>
      </div>
    </>
  )
}

function PromoCard() {
  return (
    <article className="offer promo">
      <span className="promo-icon" aria-hidden="true">
        <Wallet size={22} />
      </span>
      <h3>Combien vaut ton profil ?</h3>
      <p>Compare le salaire d'une offre à la médiane de son métier avant de postuler.</p>
      <a className="promo-cta" href="/#salaries">
        Voir les salaires par métier
      </a>
    </article>
  )
}
