import { useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2, X, CheckCircle2, ShieldCheck } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { studentService } from '../services'
import { formatSum } from '../utils/schedule'
import { formatDueDate } from './PaymentBanner'
import { t, errorText } from '../i18n'

const PROVIDERS = [
  { id: 'payme', label: 'Payme', cls: 'from-cyan-400 to-teal-600' },
  { id: 'click', label: 'Click', cls: 'from-blue-500 to-indigo-700' },
]

// Oylik to'lovni Payme / Click orqali to'lash
export default function PayModal({ billing, onClose }) {
  const [provider, setProvider] = useState('payme')
  const [loading, setLoading] = useState(false)

  const pay = async () => {
    setLoading(true)
    try {
      const res = await studentService.checkout({ provider })
      window.location.href = res.data.url
    } catch (err) {
      toast.error(errorText(err, 'To‘lovni boshlab bo‘lmadi'))
      setLoading(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
      <motion.div
        initial={{ y: 40 }}
        animate={{ y: 0 }}
        exit={{ y: 40 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-space-800 border border-space-700 rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{t('Oylik to‘lov')}</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-space-700"><X size={20} /></button>
        </div>
        <div className="rounded-xl bg-space-900/60 border border-space-700 p-4">
          <p className="text-sm text-space-400">{t('To‘lov sanasi')}: {formatDueDate(billing.dueDate)}</p>
          <p className="text-2xl font-extrabold mt-1">{formatSum(billing.debt)}</p>
          {billing.paid > 0 && <p className="text-xs text-space-500 mt-1">{t('to‘langan:')} {formatSum(billing.paid)}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {PROVIDERS.map((p) => (
            <button
              key={p.id}
              onClick={() => setProvider(p.id)}
              className={`relative rounded-xl p-4 border-2 transition-colors ${provider === p.id ? 'border-mars-500' : 'border-space-700 hover:border-space-600'}`}
            >
              <div className={`h-10 rounded-lg bg-gradient-to-r ${p.cls} flex items-center justify-center font-extrabold tracking-wide`}>{p.label}</div>
              {provider === p.id && <CheckCircle2 size={18} className="absolute -top-2 -right-2 text-mars-500 bg-space-800 rounded-full" />}
            </button>
          ))}
        </div>
        <button onClick={pay} disabled={loading} className="mars-btn w-full gap-2">
          {loading && <Loader2 size={18} className="animate-spin" />} {t('{sum} to‘lash', { sum: formatSum(billing.debt) })}
        </button>
        <p className="text-xs text-space-500 flex items-center justify-center gap-1.5">
          <ShieldCheck size={14} /> {t('To‘lov {provider} sahifasida xavfsiz amalga oshiriladi', { provider: provider === 'payme' ? 'Payme' : 'Click' })}
        </p>
      </motion.div>
    </motion.div>
  )
}
