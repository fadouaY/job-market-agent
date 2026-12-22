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
import { formatCount, formatEuros } from '../format'
import { useI18n } from '../i18n/context'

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

export function OffersPage() {
  const { t, role } = useI18n()
  const o = t.offers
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
    filters.days && {
      key: 'days',
      label: t.dates[filters.days] ?? t.lastDays(formatCount(filters.days)),
    },
    filters.role && { key: 'role', label: role(filters.role) },
    filters.kind && { key: 'kind', label: t.kinds[filters.kind] },
    filters.contract && { key: 'contract', label: t.contracts[filters.contract] },
    filters.salary_min && { key: 'salary_min', label: o.from(formatEuros(filters.salary_min, true)) },
    filters.salary_max && { key: 'salary_max', label: o.upTo(formatEuros(filters.salary_max, true)) },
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
          <h1>{o.title}</h1>
          <p className="subtitle">{page ? o.subtitleCount(formatCount(page.total)) : o.subtitle}</p>
        </div>
      </header>

      <div className="offers-toolbar">
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">{o.search}</span>
          <input
            type="search"
            placeholder={o.searchPlaceholder}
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
          <SlidersHorizontal size={15} aria-hidden="true" />
          {o.filters}
          {chips.length > 0 && ` (${formatCount(chips.length)})`}
        </button>
        {chips.map((c) => (
          <button
            key={c.key}
            type="button"
            className="filter-chip"
            onClick={() => update({ [c.key]: undefined })}
          >
            {c.label}
            <X size={13} aria-hidden="true" />
            <span className="sr-only">{o.removeFilter}</span>
          </button>
        ))}
      </div>

      <div className={showFilters ? 'offers-layout filters-open' : 'offers-layout'}>
        {facets && (
          <OfferFiltersPanel facets={facets} filters={filters} onChange={update} onReset={reset} />
        )}

        <section aria-label={o.list} aria-busy={!page}>
          {failed && (
            <p className="card notice" role="alert">
              {t.apiDown}
            </p>
          )}

          {page && page.items.length === 0 && (
            <div className="card notice">
              <p>{o.empty}</p>
              <button type="button" className="link-button" onClick={reset}>
                {o.clearFilters}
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
            <nav className="pager" aria-label={o.pages}>
              <button
                type="button"
                disabled={current <= 1}
                onClick={() => update({ page: current - 1 })}
              >
                <ChevronLeft size={15} className="flip-rtl" aria-hidden="true" />
                {o.previous}
              </button>
              <span>{o.pageOf(formatCount(current), formatCount(pages))}</span>
              <button
                type="button"
                disabled={current >= pages}
                onClick={() => update({ page: current + 1 })}
              >
                {o.next}
                <ChevronRight size={15} className="flip-rtl" aria-hidden="true" />
              </button>
            </nav>
          )}

          <p className="attribution">
            {o.attribution(
              <a href="https://www.adzuna.fr" target="_blank" rel="noopener noreferrer">
                Adzuna
              </a>,
            )}
          </p>
        </section>
      </div>
    </>
  )
}

function PromoCard() {
  const { t } = useI18n()
  return (
    <article className="offer promo">
      <span className="promo-icon" aria-hidden="true">
        <Wallet size={18} strokeWidth={1.6} />
      </span>
      <h3>{t.promo.title}</h3>
      <p>{t.promo.text}</p>
      <a className="promo-cta" href="/#salaries">
        {t.promo.cta}
      </a>
    </article>
  )
}
