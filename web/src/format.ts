const integer = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

export const formatCount = (n: number) => integer.format(n)

/** 52 000 € ou 52 k€ (forme courte pour les axes). */
export function formatEuros(amount: number, short = false): string {
  if (short && amount >= 1000) return `${integer.format(amount / 1000)} k€`
  return `${integer.format(amount)} €`
}

/** La catégorie fourre-tout du classement : toujours affichée en dernier. */
export const isCatchAll = (role: string) => role.startsWith('Autre')

export function formatMonth(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}

const UNIT_LABEL = { hour: '/ heure', day: '/ jour', month: '/ mois', year: '/ an' } as const

/** « 45 – 50 k€ » et « / an », ou null si l'annonce ne donne pas de salaire. */
export function formatSalary(
  min: number | null,
  max: number | null,
  unit: keyof typeof UNIT_LABEL | null,
): { amount: string; unit: string } | null {
  if (unit === null || (min === null && max === null)) return null
  const short = unit === 'year'
  const low = min ?? max!
  const high = max ?? min!
  const amount =
    low === high
      ? formatEuros(low, short)
      : `${formatEuros(low, short).replace(/ k?€$/, '')} – ${formatEuros(high, short)}`
  return { amount, unit: UNIT_LABEL[unit] }
}

const relative = new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto' })

/** « aujourd'hui », « hier », « il y a 3 jours ». */
export function formatAge(isoDate: string): string {
  const days = Math.round((Date.now() - new Date(isoDate).getTime()) / 86_400_000)
  return relative.format(-days, 'day')
}

/** Deux initiales pour la pastille de l'entreprise : « Keyrus » → « KE », « Data Corp » → « DC ». */
export function initials(name: string | null): string {
  if (!name) return '?'
  const words = name.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/)
  return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase()
}

/** Libellés du filtre de date (nombre de jours depuis la publication). */
export const DATE_LABEL: Record<string, string> = {
  '1': "Aujourd'hui",
  '3': '3 derniers jours',
  '7': '7 derniers jours',
  '30': '30 derniers jours',
}
