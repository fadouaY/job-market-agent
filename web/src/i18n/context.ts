import { createContext, useContext } from 'react'

import { MESSAGES, type Messages } from './messages'

export type Lang = keyof typeof MESSAGES

/** Les langues proposées, dans l'ordre du sélecteur. Le français est la langue par défaut. */
export const LANGS: { code: Lang; label: string; name: string; locale: string; dir: 'ltr' | 'rtl' }[] =
  [
    { code: 'fr', label: 'FR', name: 'Français', locale: 'fr-FR', dir: 'ltr' },
    { code: 'en', label: 'EN', name: 'English', locale: 'en-GB', dir: 'ltr' },
    // Chiffres occidentaux (« latn ») : l'usage courant au Maghreb et dans les métiers tech.
    { code: 'ar', label: 'ع', name: 'العربية', locale: 'ar-u-nu-latn', dir: 'rtl' },
  ]

export const DEFAULT_LANG: Lang = 'fr'

export interface I18n {
  lang: Lang
  t: Messages
  setLang: (lang: Lang) => void
  /** Nom affiché d'une valeur venue des données (métier, compétence, catégorie). */
  role: (value: string) => string
  skill: (value: string) => string
  category: (value: string) => string
}

export const I18nContext = createContext<I18n | null>(null)

export function useI18n(): I18n {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n doit être utilisé sous <I18nProvider>.')
  return value
}
