import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { Loader2, Wallet, Receipt, CalendarClock, Lock, CheckCircle2 } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { studentService } from '../services'
import { monthLabel, formatSum } from '../utils/schedule'
import { formatDate } from '../utils/helpers'
import { METHODS } from './AdminPayments'
import PayModal from '../components/PayModal'
import { formatDueDate } from '../components/PaymentBanner'
import { notifyBillingChanged } from '../hooks/useBilling'
import { t } from '../i18n'

export default function Payments() {
  const [data, setData] = useState(null)
  const [paying, setPaying] = useState(false)
  const [params, setParams] = useSearchParams()

  useEffect(() => {
    studentService
      .getMyPayments()
      .then((res) => setData(res.data))
      .catch(() => setData({ billing: { active: false }, payments: [] }))
  }, [])

  // Payme/Click'dan qaytgandan keyin
  useEffect(() => {
    const status = params.get('status')
    if (!status) return
    if (status === 'success') {
      toast.success(t('To‘lov qabul qilindi! Rahmat 🎉'))
      notifyBillingChanged()
    } else if (status === 'cancel') toast.error(t('To‘lov bekor qilindi'))
    params.delete('status')
    setParams(params, { replace: true })
  }, [params, setParams])

  if (!data) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-mars-500" size={30} /></div>

  const b = data.billing || { active: false }
  const due = b.active && b.debt > 0 && ['due', 'overdue'].includes(b.state)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('To‘lovlar')}</h1>
        <p className="text-space-400 text-sm">{t('Oylik to‘lovni Payme yoki Click orqali online qiling')}</p>
      </div>

      {!b.active ? (
        <div className="glass-card p-12 text-center">
          <Wallet className="mx-auto text-space-600" size={44} />
          <p className="text-space-400 mt-3">{t('Oylik to‘lov hali belgilanmagan. Admin belgilagach shu yerda ko‘rinadi.')}</p>
        </div>
      ) : (
        <div className={`rounded-2xl p-6 bg-gradient-to-br ${b.shopBlocked ? 'from-red-600 to-rose-800' : due ? 'from-amber-500 to-orange-700' : 'from-emerald-600 to-teal-800'} relative overflow-hidden`}>
          <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
          <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-sm text-white/80 flex items-center gap-1.5">
                <CalendarClock size={15} />
                {due ? t('To‘lanishi kerak') : t('Keyingi to‘lov')}: {formatDueDate(b.dueDate)}
              </p>
              <p className="text-3xl font-extrabold mt-1">{formatSum(due ? b.debt : b.amount)}</p>
              <p className="text-sm text-white/80 mt-1">
                {b.shopBlocked
                  ? t('Do‘kon yopiq. To‘lovdan so‘ng darhol ochiladi.')
                  : due
                    ? t('{date} gacha to‘lang, aks holda do‘kon yopiladi', { date: formatDueDate(b.graceUntil) })
                    : t('{n} kun qoldi · har oyning {day}-sanasi', { n: b.daysLeft, day: b.day })}
              </p>
            </div>
            <button onClick={() => setPaying(true)} className="px-6 py-3 rounded-xl bg-white text-space-900 font-bold hover:bg-white/90 shrink-0">
              {due ? t('To‘lash') : t('Oldindan to‘lash')}
            </button>
          </div>
          {b.paid > 0 && (
            <div className="relative mt-4">
              <div className="flex justify-between text-xs text-white/85">
                <span>{t('To‘langan')}: <b>{formatSum(b.paid)}</b> / {formatSum(b.amount)}</span>
                <span>{t('Qoldi')}: <b>{formatSum(b.debt)}</b></span>
              </div>
              <div className="h-1.5 rounded-full bg-white/20 mt-1.5 overflow-hidden">
                <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, Math.round((b.paid / b.amount) * 100))}%` }} />
              </div>
            </div>
          )}
          {b.shopBlocked && <Lock className="absolute right-4 bottom-4 text-white/10" size={90} />}
        </div>
      )}

      {b.lastPayment && (
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0"><CheckCircle2 size={22} /></div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-space-400">{t('Oxirgi to‘lov')}</p>
            <p className="font-bold text-lg">{formatSum(b.lastPayment.amount)}</p>
          </div>
          <div className="text-right text-xs text-space-400">
            <p>{formatDate(b.lastPayment.paidAt)}</p>
            <p>{t('{date} uchun', { date: b.lastPayment.dueDate ? formatDueDate(b.lastPayment.dueDate) : monthLabel(b.lastPayment.month) })}</p>
          </div>
        </div>
      )}

      {data.payments?.length > 0 && (
        <div className="glass-card p-5">
          <h2 className="font-bold mb-3 flex items-center gap-2"><Receipt size={18} /> {t('To‘lovlar tarixi')}</h2>
          <div className="divide-y divide-space-700/60">
            {data.payments.map((p) => (
              <div key={p._id} className="flex items-center justify-between py-3 text-sm">
                <div className="flex items-center gap-3">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                  <div>
                    <p className="font-medium">{p.group?.name || t('Oylik to‘lov')} · {p.dueDate ? formatDueDate(p.dueDate) : monthLabel(p.month)}</p>
                    <p className="text-xs text-space-500">{formatDate(p.paidAt || p.createdAt)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatSum(p.amount)}</p>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] border ${METHODS[p.method]?.cls || ''}`}>{t(METHODS[p.method]?.label) || p.method}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <AnimatePresence>{paying && <PayModal billing={{ ...b, debt: b.debt || b.amount }} onClose={() => setPaying(false)} />}</AnimatePresence>
    </div>
  )
}
