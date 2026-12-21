import type { Contract, OfferFacets, OfferFilters, OfferKind } from '../api'
import { DATE_LABEL, formatCount, formatEuros, isCatchAll } from '../format'

interface Props {
  facets: OfferFacets
  filters: OfferFilters
  onChange: (patch: Partial<OfferFilters>) => void
  onReset: () => void
}

const KINDS: { value: OfferKind; label: string }[] = [
  { value: 'job', label: 'Emploi' },
  { value: 'internship', label: 'Stage' },
  { value: 'apprenticeship', label: 'Alternance' },
]

const CONTRACTS: { value: Contract; label: string }[] = [
  { value: 'permanent', label: 'CDI' },
  { value: 'contract', label: 'CDD ou mission' },
]

/** Une liste de choix où une seule valeur est active ; recliquer la désactive. */
function ChoiceList<T extends string>({
  name,
  options,
  value,
  onSelect,
}: {
  name: string
  options: { value: T; label: string; count?: number }[]
  value: T | undefined
  onSelect: (value: T | undefined) => void
}) {
  return (
    <fieldset className="filter-group">
      <legend>{name}</legend>
      {options.map((o) => (
        <label key={o.value} className="filter-option">
          <input
            type="checkbox"
            checked={value === o.value}
            onChange={() => onSelect(value === o.value ? undefined : o.value)}
          />
          <span>{o.label}</span>
          {o.count !== undefined && <span className="filter-count">{formatCount(o.count)}</span>}
        </label>
      ))}
    </fieldset>
  )
}

export function OfferFiltersPanel({ facets, filters, onChange, onReset }: Props) {
  const count = (list: { value: string; count: number }[], v: string) =>
    list.find((c) => c.value === v)?.count

  const roles = [...facets.roles].sort(
    (a, b) => Number(isCatchAll(a.value)) - Number(isCatchAll(b.value)) || b.count - a.count,
  )

  const hist = facets.salary_histogram
  const floor = hist[0]?.start ?? 20_000
  const ceil = hist.at(-1)?.end ?? 120_000
  const low = filters.salary_min ?? floor
  const high = filters.salary_max ?? ceil
  const peak = Math.max(...hist.map((h) => h.count), 1)

  return (
    <aside className="card filters" aria-label="Filtres">
      <div className="filters-head">
        <h2 className="card-title">Filtres</h2>
        <button type="button" className="link-button" onClick={onReset}>
          Tout effacer
        </button>
      </div>

      <ChoiceList
        name="Métier"
        options={roles.map((r) => ({ value: r.value, label: r.value, count: r.count }))}
        value={filters.role}
        onSelect={(role) => onChange({ role })}
      />

      <ChoiceList
        name="Type d'offre"
        options={KINDS.map((k) => ({ ...k, count: count(facets.kinds, k.value) }))}
        value={filters.kind}
        onSelect={(kind) => onChange({ kind })}
      />

      <ChoiceList
        name="Date de publication"
        options={facets.dates.map((d) => ({
          value: d.value,
          label: DATE_LABEL[d.value] ?? `${d.value} derniers jours`,
          count: d.count,
        }))}
        value={filters.days === undefined ? undefined : String(filters.days)}
        onSelect={(days) => onChange({ days: days === undefined ? undefined : Number(days) })}
      />

      <ChoiceList
        name="Contrat"
        options={CONTRACTS.map((c) => ({ ...c, count: count(facets.contracts, c.value) }))}
        value={filters.contract}
        onSelect={(contract) => onChange({ contract })}
      />

      <fieldset className="filter-group">
        <legend>Salaire annuel brut</legend>
        <div className="histogram" aria-hidden="true">
          {hist.map((h) => (
            <span
              key={h.start}
              className={h.end > low && h.start < high ? 'is-in' : ''}
              style={{ height: `${Math.max(6, (h.count / peak) * 100)}%` }}
            />
          ))}
        </div>
        <div className="range">
          <input
            type="range"
            min={floor}
            max={ceil}
            step={5000}
            value={low}
            aria-label="Salaire minimum"
            onChange={(e) => {
              const v = Math.min(Number(e.target.value), high - 5000)
              onChange({ salary_min: v <= floor ? undefined : v })
            }}
          />
          <input
            type="range"
            min={floor}
            max={ceil}
            step={5000}
            value={high}
            aria-label="Salaire maximum"
            onChange={(e) => {
              const v = Math.max(Number(e.target.value), low + 5000)
              onChange({ salary_max: v >= ceil ? undefined : v })
            }}
          />
        </div>
        <div className="range-values">
          <span>{formatEuros(low, true)}</span>
          <span>{high >= ceil ? `${formatEuros(ceil, true)} et plus` : formatEuros(high, true)}</span>
        </div>
        <p className="filter-note">Le filtre de salaire écarte les offres qui n'en indiquent pas.</p>
      </fieldset>
    </aside>
  )
}
