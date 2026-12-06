import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import ru from './ru'
import en from './en'

// Kalit — o'zbekcha matnning o'zi: t('Bosh sahifa') -> 'Главная' (ru) / 'Home' (en).
// Tarjima topilmasa o'zbekcha matn chiqadi. {name} kabi o'rinlar vars bilan to'ldiriladi.
export const LANGUAGES = [
  { id: 'uz', label: 'O‘zbekcha', short: 'UZ', locale: 'uz-UZ' },
  { id: 'ru', label: 'Русский', short: 'RU', locale: 'ru-RU' },
  { id: 'en', label: 'English', short: 'EN', locale: 'en-US' },
]

const DICTS = { uz: {}, ru, en }
const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('lang') : null
let current = LANGUAGES.some((l) => l.id === saved) ? saved : 'uz'

export const getLang = () => current
export const getLocale = () => LANGUAGES.find((l) => l.id === current)?.locale || 'uz-UZ'

export function t(text, vars) {
  if (text === undefined || text === null) return ''
  let out = DICTS[current]?.[text] ?? text
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m))
  return out
}

// Server xatolarini ham tarjima qilamiz (backend o'zbekcha matn qaytaradi)
export const errorText = (err, fallback) => t(err?.response?.data?.message || fallback || 'Xatolik')

const LangContext = createContext({ lang: current, setLang: () => {} })

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(current)

  const setLang = useCallback((id) => {
    current = id
    localStorage.setItem('lang', id)
    setLangState(id)
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  // key={lang}: til o'zgarsa butun daraxt qayta chiziladi, shuning uchun komponentlarga hook kerak emas
  return (
    <LangContext.Provider value={{ lang, setLang }}>
      <div key={lang} className="contents">{children}</div>
    </LangContext.Provider>
  )
}

export const useLang = () => useContext(LangContext)
