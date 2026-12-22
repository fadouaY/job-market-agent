// Mise en forme des nombres, montants et dates dans la langue choisie.
// La langue est réglée par `setFormatLocale` (appelé par le fournisseur de langue).

let locale = 'fr-FR'

export function setFormatLocale(next: string) {
  locale = next
}

export const formatCount = (n: number) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n)

export const formatPercent = (ratio: number) =>
  new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(ratio)

const euros = (short: boolean) =>
  new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
    // Forme courte pour les axes et les fourchettes : « 52 k€ », « €52K ».
    ...(short ? { notation: 'compact', maximumSignificantDigits: 3 } : {}),
  })

/** 52 000 € ou 52 k€ (forme courte pour les axes). */
export function formatEuros(amount: number, short = false): string {
  return euros(short && amount >= 1000).format(amount)
}

/** « 45–50 k€ » : une fourchette, avec l'unité une seule fois. */
export function formatEuroRange(low: number, high: number, short = false): string {
  if (low === high) return formatEuros(low, short)
  return euros(short && low >= 1000).formatRange(low, high)
}

/** La catégorie fourre-tout du classement : toujours affichée en dernier. */
export const isCatchAll = (role: string) => role.startsWith('Autre')

export function formatMonth(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString(locale, { month: 'long', year: 'numeric' })
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })
}

/** Le montant d'une annonce (« 45–50 k€ »), ou null si elle ne donne pas de salaire. */
export function formatSalary(
  min: number | null,
  max: number | null,
  unit: 'hour' | 'day' | 'month' | 'year' | null,
): string | null {
  if (unit === null || (min === null && max === null)) return null
  return formatEuroRange(min ?? max!, max ?? min!, unit === 'year')
}

/** « aujourd'hui », « hier », « il y a 3 jours ». */
export function formatAge(isoDate: string): string {
  const days = Math.round((Date.now() - new Date(isoDate).getTime()) / 86_400_000)
  return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-days, 'day')
}

/** Deux initiales pour la pastille de l'entreprise : « Keyrus » → « KE », « Data Corp » → « DC ». */
export function initials(name: string | null): string {
  if (!name) return '?'
  const words = name.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/)
  return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase()
}
