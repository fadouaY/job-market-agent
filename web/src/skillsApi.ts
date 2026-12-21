// Types identiques aux modèles Pydantic de src/job_market/api/skills.py.

export interface RoleSummary {
  role_family: string
  n_offers: number
  n_offers_with_skills: number
}

export interface RoadmapSkill {
  skill: string
  category: string
  n_offers: number
  share: number // 0 à 1, parmi les annonces qui citent au moins une compétence
}

export interface RoadmapStep {
  level: 1 | 2 | 3
  label: string
  skills: RoadmapSkill[]
}

export interface Roadmap {
  role_family: string
  n_offers: number
  n_offers_with_skills: number
  is_small_sample: boolean
  min_offers: number
  steps: RoadmapStep[]
}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api${path}`, { signal })
  if (!response.ok) throw new Error(`${path} : HTTP ${response.status}`)
  return response.json() as Promise<T>
}

export const fetchSkillRoles = () => get<RoleSummary[]>('/skills/roles')

export const fetchRoadmap = (role: string, signal?: AbortSignal) =>
  get<Roadmap>(`/skills/roadmap?role=${encodeURIComponent(role)}`, signal)

// ---------- « Je sais déjà » : mémorisé dans ce navigateur, jamais envoyé au serveur ----------

const KNOWN_KEY = 'skills-known'

export function readKnownSkills(): Set<string> {
  try {
    const raw = window.localStorage.getItem(KNOWN_KEY)
    return new Set(raw ? (JSON.parse(raw) as string[]) : [])
  } catch {
    return new Set() // stockage indisponible (navigation privée) ou valeur abîmée
  }
}

export function writeKnownSkills(known: Set<string>) {
  try {
    window.localStorage.setItem(KNOWN_KEY, JSON.stringify([...known].sort()))
  } catch {
    // Sans stockage, les cases restent cochées pour la visite en cours seulement.
  }
}
