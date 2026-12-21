// Types identiques aux modèles Pydantic de l'API (src/job_market/api/models.py).

export type PayType = 'annual_salary' | 'daily_rate'

export interface SalaryByRole {
  role_family: string
  pay_type: PayType
  n_offers: number
  p25: number
  median: number
  p75: number
  is_small_sample: boolean
}

export interface OffersByRoleMonth {
  role_family: string
  month: string // AAAA-MM-01
  n_offers: number
  n_internships: number
  n_apprenticeships: number
  n_jobs: number
  n_days_covered: number
}

async function get<T>(path: string): Promise<T> {
  const response = await fetch(`/api${path}`)
  if (!response.ok) throw new Error(`${path} : HTTP ${response.status}`)
  return response.json() as Promise<T>
}

export const fetchSalaries = () => get<SalaryByRole[]>('/stats/salaries')
export const fetchOffersByRole = () => get<OffersByRoleMonth[]>('/stats/offers-by-role')

// ---------- Offres ----------

export type OfferKind = 'job' | 'internship' | 'apprenticeship'
export type Contract = 'permanent' | 'contract'

export interface Offer {
  offer_key: string
  title: string
  company: string | null
  location: string | null
  region: string | null
  published_at: string
  contract_type: Contract | null
  role_family: string
  kind: OfferKind
  salary_min: number | null
  salary_max: number | null
  salary_unit: 'hour' | 'day' | 'month' | 'year' | null
  url: string
}

export interface OffersPage {
  total: number
  page: number
  page_size: number
  items: Offer[]
}

export interface Count {
  value: string
  count: number
}

export interface OfferFacets {
  roles: Count[]
  dates: Count[]
  contracts: Count[]
  kinds: Count[]
  salary_histogram: { start: number; end: number; count: number }[]
}

export interface OfferFilters {
  role?: string
  contract?: Contract
  kind?: OfferKind
  salary_min?: number
  salary_max?: number
  q?: string
  /** Publiées depuis N jours (1 = aujourd'hui). */
  days?: number
  page?: number
}

export function fetchOffers(filters: OfferFilters, signal?: AbortSignal): Promise<OffersPage> {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') params.set(key, String(value))
  }
  return fetch(`/api/offers?${params}`, { signal }).then((r) => {
    if (!r.ok) throw new Error(`/offers : HTTP ${r.status}`)
    return r.json() as Promise<OffersPage>
  })
}

export const fetchFacets = () => get<OfferFacets>('/offers/facets')
