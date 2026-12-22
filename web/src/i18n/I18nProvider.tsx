import { useLayoutEffect, useMemo, useState, type ReactNode } from 'react'

import { setFormatLocale } from '../format'
import { DEFAULT_LANG, I18nContext, LANGS, type I18n, type Lang } from './context'
import { MESSAGES } from './messages'

const STORAGE_KEY = 'lang'

// Un lien peut imposer la langue (« ?lang=en ») ; sinon la langue choisie est mémorisée dans
// ce navigateur ; sinon, le français.
function readLang(): Lang {
  const asked = new URLSearchParams(window.location.search).get('lang')
  if (asked && asked in MESSAGES) return asked as Lang
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved && saved in MESSAGES) return saved as Lang
  } catch {
    // stockage indisponible (navigation privée) : langue par défaut
  }
  return DEFAULT_LANG
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang)
  const meta = LANGS.find((l) => l.code === lang)!

  // Avant le rendu des enfants : les nombres et les dates suivent la langue choisie.
  setFormatLocale(meta.locale)

  useLayoutEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dir = meta.dir
    document.title = `Pivot · ${MESSAGES[lang].brandSub}`
  }, [lang, meta.dir])

  const value = useMemo<I18n>(() => {
    const t = MESSAGES[lang]
    return {
      lang,
      t,
      setLang: (next) => {
        setLangState(next)
        // Le choix fait sur la page l'emporte sur un éventuel « ?lang= » du lien.
        const url = new URL(window.location.href)
        if (url.searchParams.has('lang')) {
          url.searchParams.delete('lang')
          window.history.replaceState(null, '', url)
        }
        try {
          window.localStorage.setItem(STORAGE_KEY, next)
        } catch {
          // sans stockage, le choix vaut pour la visite en cours
        }
      },
      role: (v) => t.roles[v] ?? v,
      skill: (v) => t.skillNames[v] ?? v,
      category: (v) => t.categories[v] ?? v,
    }
  }, [lang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
