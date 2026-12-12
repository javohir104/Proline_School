import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Wallet, Lock } from 'lucide-react'
import PayModal from './PayModal'
import { formatSum, MONTHS } from '../utils/schedule'
import { t } from '../i18n'

// "2026-12-05" -> "5 Dekabr"
export const formatDueDate = (key) => {
  if (!key) return ''
  const [, m, d] = key.split('-').map(Number)
  return `${d} ${t(MONTHS[m - 1])}`
}

// To'lov kuni kelganda butun sayt bo'ylab ko'rinadigan "To'lash" tugmasi
export default function PaymentBanner({ billing }) {
  const [open, setOpen] = useState(false)
  if (!billing?.active || billing.debt <= 0 || !['due', 'overdue'].includes(billing.state)) return null
  const blocked = billing.shopBlocked
  const today = billing.daysLeft === 0

  return (
    <>
      <div className={`mb-6 rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row sm:items-center gap-4 border ${blocked ? 'bg-red-500/10 border-red-500/40' : 'bg-amber-500/10 border-amber-500/40'}`}>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${blocked ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'}`}>
          {blocked ? <Lock size={22} /> : <Wallet size={22} />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold">
            {blocked ? t('Do‘kon yopildi: oylik to‘lov qilinmagan') : today ? t('Bugun oylik to‘lov kuni') : t('Oylik to‘lov muddati keldi')}
          </p>
          <p className="text-sm text-space-300">
            {formatSum(billing.debt)} ·{' '}
            {blocked
              ? t('To‘lovdan so‘ng do‘kon darhol ochiladi')
              : t('{date} gacha to‘lang, aks holda do‘kon yopiladi', { date: formatDueDate(billing.graceUntil) })}
          </p>
          {/* Online to'lov ulanmaguncha: adminga borib to'lash */}
          <p className="text-sm font-semibold mt-1">{t('Online to‘lov hali qo‘shilmagan. Adminga borib Click yoki naqd to‘lov qiling')}</p>
        </div>
        <button onClick={() => setOpen(true)} className={`px-5 py-3 rounded-xl font-bold text-white shrink-0 ${blocked ? 'bg-red-600 hover:bg-red-500' : 'mars-btn'}`}>
          {t('To‘lash')}
        </button>
      </div>
      <AnimatePresence>{open && <PayModal billing={billing} onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  )
}
