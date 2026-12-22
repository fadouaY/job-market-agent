import type { LucideIcon } from 'lucide-react'

import { useI18n } from '../i18n/context'

interface Props {
  id: string
  title: string
  icon: LucideIcon
  children: React.ReactNode
}

/** Bloc annoncé mais pas encore alimenté : on dit ce qu'il montrera, sans chiffre inventé. */
export function SoonCard({ id, title, icon: Icon, children }: Props) {
  const { t } = useI18n()
  return (
    <section id={id} className="card soon" aria-labelledby={`${id}-title`}>
      <span className="soon-icon" aria-hidden="true">
        <Icon size={18} strokeWidth={1.6} />
      </span>
      <h2 id={`${id}-title`} className="card-title">
        {title}
      </h2>
      <p>{children}</p>
      <span className="soon-badge">{t.dashboard.soonBadge}</span>
    </section>
  )
}
