import { useEffect, useRef, useState } from 'react'
import { Globe, Check } from 'lucide-react'
import { LANGUAGES, useLang } from '../i18n'

export default function LanguageSwitcher({ compact = false, className = '' }) {
  const { lang, setLang } = useLang()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const active = LANGUAGES.find((l) => l.id === lang)

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 px-3 h-9 rounded-lg bg-space-800 hover:bg-space-700 border border-space-700 text-sm font-semibold"
      >
        <Globe size={16} className="text-mars-400" />
        {compact ? active.short : active.label}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-40 rounded-xl bg-space-800 border border-space-700 shadow-2xl p-1 z-50">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              onClick={() => { setLang(l.id); setOpen(false) }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm ${l.id === lang ? 'bg-mars-600/20 text-white' : 'text-space-300 hover:bg-space-700'}`}
            >
              <span><b className="mr-2 text-xs text-space-400">{l.short}</b>{l.label}</span>
              {l.id === lang && <Check size={15} className="text-mars-400" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
