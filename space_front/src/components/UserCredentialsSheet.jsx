import { motion } from 'framer-motion'
import { Copy, KeyRound, User, Phone, X, Check } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'react-hot-toast'
import { Avatar } from './ui'
import { t } from '../i18n'

// Foydalanuvchi ustiga bosilganda ochiladigan oyna: login va parol to'liq ko'rinadi.
// Telefonda pastdan chiqadi (bottom sheet), kompyuterda markazda.
export default function UserCredentialsSheet({ user, onClose }) {
  const [copied, setCopied] = useState('')
  if (!user) return null

  const login = user.login || user.email || '—'
  const password = user.plainPassword || ''

  const copy = (key, value) => {
    navigator.clipboard?.writeText(value)
    setCopied(key)
    toast.success(t('Nusxalandi'))
    setTimeout(() => setCopied((c) => (c === key ? '' : c)), 1500)
  }

  const allText = `ProLine\n${user.name}\n${t('Login')}: ${login}\n${t('Parol')}: ${password || '—'}\n${window.location.origin}`

  const Field = ({ id, icon: Icon, label, value, wide }) => (
    <button
      type="button"
      onClick={() => value && copy(id, value)}
      className="w-full text-left rounded-2xl bg-black/25 border border-white/10 p-4 active:scale-[0.98] transition-transform"
    >
      <span className="text-xs text-mars-200 flex items-center gap-1.5">
        <Icon size={13} /> {label}
        <span className="ml-auto text-white/60">{copied === id ? <Check size={15} className="text-emerald-300" /> : <Copy size={14} />}</span>
      </span>
      <span className={`block font-mono font-extrabold mt-1.5 break-all select-all ${wide ? 'text-2xl tracking-[0.2em]' : 'text-xl tracking-wider'}`}>
        {value || '—'}
      </span>
    </button>
  )

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 80, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: 'spring', damping: 26, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-space-800 border border-space-700 rounded-t-3xl sm:rounded-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl"
      >
        <div className="mx-auto w-10 h-1.5 rounded-full bg-space-600 mb-4 sm:hidden" />
        <div className="flex items-center gap-3">
          <Avatar name={user.name} src={user.avatar} user={user} size="w-12 h-12" online={false} />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-lg leading-tight break-words">{user.name}</p>
            {user.phone && (
              <a href={`tel:${user.phone}`} className="text-sm text-space-400 flex items-center gap-1.5 mt-0.5">
                <Phone size={13} /> {user.phone}
              </a>
            )}
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-space-400 hover:text-white hover:bg-space-700" title={t('Yopish')}>
            <X size={20} />
          </button>
        </div>

        <div className="mt-5 rounded-3xl bg-gradient-to-br from-mars-600 via-mars-700 to-mars-950 p-3 space-y-3 relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full bg-white/10 pointer-events-none" />
          <Field id="login" icon={User} label={t('Login')} value={login} />
          <Field id="password" icon={KeyRound} label={t('Parol')} value={password} wide />
          {!password && <p className="text-[11px] text-mars-100/80 px-1">{t('Bu akkaunt eski: parol saqlanmagan.')}</p>}
        </div>

        <button onClick={() => copy('all', allText)} className="mars-btn w-full gap-2 mt-4">
          {copied === 'all' ? <Check size={18} /> : <Copy size={18} />} {t('Nusxalash')}
        </button>
      </motion.div>
    </motion.div>
  )
}
