import { Copy, KeyRound, User } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { t } from '../i18n'

// Avtomatik yaratilgan login (8 raqam) va parol (5 raqam). Admin keyin ham ro'yxatda ko'ra oladi.
export default function CredentialsCard({ name, credentials }) {
  const text = `ProLine\n${name ? `${name}\n` : ''}${t('Login')}: ${credentials.login}\n${t('Parol')}: ${credentials.password}\n${window.location.origin}`

  const copy = () => {
    navigator.clipboard?.writeText(text)
    toast.success(t('Nusxalandi'))
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-br from-mars-700 to-mars-950 p-5 border border-mars-500/30">
        {name && <p className="font-semibold mb-3">{name}</p>}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-black/25 p-3">
            <p className="text-xs text-mars-200 flex items-center gap-1.5"><User size={13} /> {t('Login')}</p>
            <p className="text-2xl font-mono font-extrabold tracking-wider mt-1 select-all">{credentials.login}</p>
          </div>
          <div className="rounded-xl bg-black/25 p-3">
            <p className="text-xs text-mars-200 flex items-center gap-1.5"><KeyRound size={13} /> {t('Parol')}</p>
            <p className="text-2xl font-mono font-extrabold tracking-[0.25em] mt-1 select-all">{credentials.password}</p>
          </div>
        </div>
      </div>
      <p className="text-xs text-amber-300/90">{t('Login va parol “Arizalar” va “Foydalanuvchilar” bo‘limida ham ko‘rinib turadi.')}</p>
      <button onClick={copy} className="mars-btn-outline w-full gap-2"><Copy size={16} /> {t('Nusxalash')}</button>
    </div>
  )
}
