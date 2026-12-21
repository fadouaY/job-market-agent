import type { LucideIcon } from 'lucide-react'

interface Props {
  id: string
  title: string
  icon: LucideIcon
  children: React.ReactNode
}

/** Bloc annoncé mais pas encore alimenté : on dit ce qu'il montrera, sans chiffre inventé. */
export function SoonCard({ id, title, icon: Icon, children }: Props) {
  return (
    <section id={id} className="card soon" aria-labelledby={`${id}-title`}>
      <span className="soon-icon" aria-hidden="true">
        <Icon size={22} strokeWidth={1.8} />
      </span>
      <h2 id={`${id}-title`} className="card-title">
        {title}
      </h2>
      <p>{children}</p>
      <span className="soon-badge">Bientôt disponible</span>
    </section>
  )
}
