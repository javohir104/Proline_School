import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, Loader2, Wallet, AlertTriangle, Plus, X, Banknote, CreditCard, Receipt, Search, Settings2, Lock, Crown } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { adminService } from '../services'
import { Avatar } from '../components/ui'
import { toMonthKey, shiftMonth, monthLabel, formatSum, todayKey } from '../utils/schedule'
import { formatDate } from '../utils/helpers'
import { formatDueDate } from '../components/PaymentBanner'
import { t, errorText } from '../i18n'
import { confirmDialog } from '../components/ConfirmDialog'

export const METHODS = {
  payme: { label: 'Payme', cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40' },
  click: { label: 'Click', cls: 'bg-blue-500/15 text-blue-300 border-blue-500/40' },
  cash: { label: 'Naqd', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  card: { label: 'Karta', cls: 'bg-violet-500/15 text-violet-300 border-violet-500/40' },
}

export const STATUSES = {
  paid: { label: 'To‘langan', cls: 'text-emerald-400' },
  pending: { label: 'Kutilmoqda', cls: 'text-amber-400' },
  failed: { label: 'Bekor', cls: 'text-red-400' },
}

// Oylik to'lov holatlari
const STATE = {
  none: { label: 'Belgilanmagan', cls: 'bg-space-700/60 text-space-400 border-space-600' },
  upcoming: { label: 'Kutilmoqda', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
  due: { label: 'To‘lov kuni', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  overdue: { label: 'Do‘kon yopiq', cls: 'bg-red-500/15 text-red-300 border-red-500/40' },
}

const FILTERS = [
  { id: 'all', label: 'Hammasi' },
  { id: 'due', label: 'Muddati kelgan' },
  { id: 'overdue', label: 'Do‘kon yopiq' },
  { id: 'none', label: 'Belgilanmagan' },
]

const isPremium = (u) => Boolean(u?.premiumUntil && new Date(u.premiumUntil) > new Date())

export default function AdminPayments() {
  const [tab, setTab] = useState('billing')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('To‘lovlar')}</h1>
        <p className="text-space-400 text-sm">{t('Har bir o‘quvchiga oylik to‘lov summasi va sanasini belgilang. Online to‘lovlar avtomatik tushadi, naqdini qo‘lda kiriting.')}</p>
      </div>

      <div className="flex gap-2">
        {[
          { id: 'billing', label: 'Oylik to‘lovlar' },
          { id: 'history', label: 'To‘lovlar tarixi' },
        ].map((tt) => (
          <button
            key={tt.id}
            onClick={() => setTab(tt.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium ${tab === tt.id ? 'bg-mars-600 text-white' : 'bg-space-800 text-space-400 hover:text-white'}`}
          >
            {t(tt.label)}
          </button>
        ))}
      </div>

      {tab === 'billing' ? <BillingTab /> : <HistoryTab />}
    </div>
  )
}

function BillingTab() {
  const [students, setStudents] = useState(null)
  const [graceDays, setGraceDays] = useState(2)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState(null)
  const [accepting, setAccepting] = useState(null)

  const load = useCallback(async () => {
    try {
      const res = await adminService.getBilling({ search: search || undefined })
      setStudents(res.data.students || [])
      setGraceDays(res.data.graceDays ?? 2)
    } catch (err) {
      toast.error(errorText(err, 'Yuklab bo‘lmadi'))
      setStudents([])
    }
  }, [search])

  useEffect(() => {
    const tt = setTimeout(load, 300)
    return () => clearTimeout(tt)
  }, [load])

  const counts = useMemo(() => {
    const list = students || []
    const dueList = list.filter((s) => s.billing.debt > 0 && ['due', 'overdue'].includes(s.billing.state))
    return {
      due: dueList.length,
      dueSum: dueList.reduce((sum, s) => sum + s.billing.debt, 0),
      overdue: list.filter((s) => s.billing.shopBlocked).length,
      none: list.filter((s) => !s.billing.active).length,
    }
  }, [students])

  const shown = (students || []).filter((s) => {
    if (filter === 'all') return true
    if (filter === 'none') return !s.billing.active
    if (filter === 'overdue') return s.billing.shopBlocked
    return s.billing.debt > 0 && ['due', 'overdue'].includes(s.billing.state)
  })

  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-3 gap-4">
        <SummaryCard icon={AlertTriangle} label={t('Muddati kelgan ({n})', { n: counts.due })} value={formatSum(counts.dueSum)} cls="from-amber-500 to-orange-700" />
        <SummaryCard icon={Lock} label={t('Do‘koni yopilganlar')} value={counts.overdue} cls="from-red-500 to-rose-700" />
        <SummaryCard icon={Settings2} label={t('Sanasi belgilanmagan')} value={counts.none} cls="from-slate-500 to-slate-700" />
      </div>

      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-3.5 text-space-500" />
          <input className="input-field pl-10" placeholder={t('Ism, login yoki telefon bo‘yicha qidirish')} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-2 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3 py-2 rounded-xl text-sm font-medium border ${filter === f.id ? 'bg-mars-600 border-mars-600 text-white' : 'border-space-700 text-space-300 hover:text-white'}`}
            >
              {t(f.label)}
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-space-500">{t('To‘lov kunidan keyin {n} kun ichida to‘lanmasa, o‘quvchining do‘koni avtomatik yopiladi va to‘lovdan keyin ochiladi.', { n: graceDays })}</p>

      {!students ? (
        <Spinner />
      ) : shown.length === 0 ? (
        <div className="glass-card p-12 text-center text-space-400">{t('Hech kim topilmadi')}</div>
      ) : (
        <div className="glass-card divide-y divide-space-700/60">
          {shown.map((s) => {
            const b = s.billing
            const st = STATE[b.shopBlocked ? 'overdue' : b.state === 'overdue' ? 'due' : b.state] || STATE.none
            const owes = b.active && b.debt > 0 && ['due', 'overdue'].includes(b.state)
            return (
              <div key={s._id} className="flex flex-col md:flex-row md:items-center gap-3 p-4">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Avatar name={s.name} src={s.avatar} user={s} size="w-10 h-10" online={false} />
                  <div className="min-w-0">
                    <p className="font-semibold truncate flex items-center gap-1.5">
                      {s.name}
                      {isPremium(s) && <Crown size={13} className="text-amber-300" fill="currentColor" />}
                    </p>
                    <p className="text-xs text-space-400 truncate">
                      {s.login && <span className="font-mono">{s.login}</span>}
                      {s.phone && <> · {s.phone}</>}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 justify-between md:justify-end flex-wrap">
                  {b.active ? (
                    <div className="text-left md:text-right">
                      <p className={`font-bold ${owes ? 'text-red-300' : ''}`}>{formatSum(owes ? b.debt : b.amount)}</p>
                      <p className="text-xs text-space-400">{formatDueDate(b.dueDate)} · {t('har oy {day}-sana', { day: b.day })}</p>
                      {b.paid > 0 && <p className="text-xs text-emerald-400">{t('To‘langan')}: {formatSum(b.paid)} / {formatSum(b.amount)}</p>}
                    </div>
                  ) : null}
                  {b.lastPayment && (
                    <div className="text-left md:text-right text-xs">
                      <p className="text-space-400">{t('Oxirgi to‘lov')}</p>
                      <p className="font-semibold text-emerald-400">{formatSum(b.lastPayment.amount)}</p>
                      <p className="text-space-500">{formatDate(b.lastPayment.paidAt)}</p>
                    </div>
                  )}
                  <span className={`text-[11px] px-2.5 py-1 rounded-full border font-semibold ${st.cls}`}>{t(st.label)}</span>
                  <div className="flex gap-1.5">
                    <button onClick={() => setEditing(s)} className="w-9 h-9 rounded-lg bg-space-700 text-space-300 hover:text-white flex items-center justify-center" title={t('Sozlash')}>
                      <Settings2 size={16} />
                    </button>
                    {b.active && (
                      <button onClick={() => setAccepting(s)} className="px-3 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold flex items-center gap-1.5">
                        <Plus size={16} /> {t('Qabul qilish')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <AnimatePresence>
        {editing && <BillingModal student={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />}
        {accepting && <AcceptModal student={accepting} onClose={() => setAccepting(null)} onSaved={() => { setAccepting(null); load() }} />}
      </AnimatePresence>
    </div>
  )
}

function HistoryTab() {
  const [month, setMonth] = useState(toMonthKey(new Date()))
  const [payments, setPayments] = useState(null)
  const [summary, setSummary] = useState({})

  useEffect(() => {
    setPayments(null)
    adminService
      .getPayments({ month })
      .then((res) => {
        setPayments(res.data.payments || [])
        setSummary(res.data.summary || {})
      })
      .catch((err) => {
        toast.error(errorText(err, 'To‘lovlarni yuklab bo‘lmadi'))
        setPayments([])
      })
  }, [month])

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="grid grid-cols-2 gap-4 flex-1 max-w-xl">
          <SummaryCard icon={Wallet} label={t('Tushum')} value={formatSum(summary.paidSum)} cls="from-emerald-500 to-teal-700" />
          <SummaryCard icon={Receipt} label={t('To‘lovlar soni')} value={summary.count ?? 0} cls="from-sky-500 to-blue-700" />
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setMonth(shiftMonth(month, -1))} className="p-2 rounded-lg bg-space-800 hover:bg-space-700"><ChevronLeft size={18} /></button>
          <span className="min-w-[130px] text-center font-semibold">{monthLabel(month)}</span>
          <button onClick={() => setMonth(shiftMonth(month, 1))} className="p-2 rounded-lg bg-space-800 hover:bg-space-700"><ChevronRight size={18} /></button>
        </div>
      </div>

      {!payments ? (
        <Spinner />
      ) : payments.length === 0 ? (
        <div className="glass-card p-12 text-center text-space-400">{t('Bu oyda to‘lov yo‘q')}</div>
      ) : (
        <div className="glass-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-space-400 border-b border-space-700">
                <th className="px-4 py-3 font-medium">{t('O‘quvchi')}</th>
                <th className="px-4 py-3 font-medium">{t('To‘lov sanasi')}</th>
                <th className="px-4 py-3 font-medium">{t('Summa')}</th>
                <th className="px-4 py-3 font-medium">{t('Usul')}</th>
                <th className="px-4 py-3 font-medium">{t('Holat')}</th>
                <th className="px-4 py-3 font-medium">{t('Sana')}</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p._id} className="border-b border-space-700/50">
                  <td className="px-4 py-3 font-medium">{p.student?.name}</td>
                  <td className="px-4 py-3 text-space-300">{p.dueDate ? formatDueDate(p.dueDate) : p.group?.name}</td>
                  <td className="px-4 py-3 font-semibold">{formatSum(p.amount)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs border ${METHODS[p.method]?.cls || ''}`}>{t(METHODS[p.method]?.label) || p.method}</span>
                  </td>
                  <td className={`px-4 py-3 ${STATUSES[p.status]?.cls || ''}`}>{t(STATUSES[p.status]?.label) || p.status}</td>
                  <td className="px-4 py-3 text-space-400">{formatDate(p.paidAt || p.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Spinner() {
  return <div className="flex justify-center py-16"><Loader2 className="animate-spin text-mars-500" size={30} /></div>
}

function SummaryCard({ icon: Icon, label, value, cls }) {
  return (
    <div className="glass-card p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${cls} flex items-center justify-center shrink-0`}><Icon size={22} /></div>
      <div className="min-w-0">
        <p className="text-sm text-space-400 truncate">{label}</p>
        <p className="text-xl font-bold">{value}</p>
      </div>
    </div>
  )
}

function ModalShell({ title, onClose, onSubmit, children }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.form
        initial={{ y: 20, scale: 0.97 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 20, scale: 0.97 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={onSubmit}
        className="w-full max-w-md bg-space-800 border border-space-700 rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-space-700"><X size={20} /></button>
        </div>
        {children}
      </motion.form>
    </motion.div>
  )
}

// Summa va navbatdagi to'lov sanasi (keyin har oy shu kuni)
function BillingModal({ student, onClose, onSaved }) {
  const b = student.billing
  const [amount, setAmount] = useState(b.active ? b.amount : '')
  const [date, setDate] = useState(b.active ? b.dueDate : todayKey())
  const [saving, setSaving] = useState(false)
  const day = Number(String(date).slice(8, 10)) || ''

  const save = async (payload) => {
    setSaving(true)
    try {
      await adminService.setBilling(student._id, payload)
      toast.success(t('Saqlandi'))
      onSaved()
    } catch (err) {
      toast.error(errorText(err, 'Saqlab bo‘lmadi'))
    } finally {
      setSaving(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    save({ amount: Number(amount), nextDue: date })
  }

  const disable = async () => {
    if (!(await confirmDialog({ title: 'Rostdan ham davom etmoqchimisiz?', message: t('{name} uchun oylik to‘lov o‘chirilsinmi? Do‘kon bloklanmaydi.', { name: student.name }), danger: true }))) return
    save({ nextDue: null })
  }

  return (
    <ModalShell title={t('Oylik to‘lov')} onClose={onClose} onSubmit={submit}>
      <p className="text-sm text-space-300">{student.name}</p>
      <label className="block space-y-1">
        <span className="text-xs text-space-400">{t('Oylik summa (so‘m)')}</span>
        <input type="number" min="1000" step="1000" className="input-field" value={amount} onChange={(e) => setAmount(e.target.value)} required />
      </label>
      <label className="block space-y-1">
        <span className="text-xs text-space-400">{t('Navbatdagi to‘lov sanasi')}</span>
        <input type="date" className="input-field" value={date} onChange={(e) => setDate(e.target.value)} required />
      </label>
      {day && <p className="text-xs text-space-400">{t('Keyin har oyning {day}-sanasida to‘lov kuni bo‘ladi. O‘sha kuni o‘quvchiga bitta eslatma boradi.', { day })}</p>}
      <div className="flex gap-2">
        {b.active && (
          <button type="button" onClick={disable} disabled={saving} className="px-4 py-3 rounded-xl bg-space-700/60 hover:bg-red-500/15 hover:text-red-300 text-sm font-medium">
            {t('O‘chirish')}
          </button>
        )}
        <button type="submit" disabled={saving} className="mars-btn flex-1 gap-2">
          {saving && <Loader2 size={18} className="animate-spin" />} {t('Saqlash')}
        </button>
      </div>
    </ModalShell>
  )
}

function AcceptModal({ student, onClose, onSaved }) {
  const b = student.billing
  const [amount, setAmount] = useState(b.debt > 0 ? b.debt : b.amount)
  const [method, setMethod] = useState('cash')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await adminService.createPayment({ student: student._id, amount: Number(amount), method, note })
      toast.success(t('To‘lov qabul qilindi'))
      onSaved()
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title={t('To‘lov qabul qilish')} onClose={onClose} onSubmit={submit}>
      <div className="rounded-xl bg-space-900/60 border border-space-700 p-4 text-sm space-y-1">
        <p><span className="text-space-500">{t('O‘quvchi:')}</span> {student.name}</p>
        <p><span className="text-space-500">{t('To‘lov sanasi')}:</span> {formatDueDate(b.dueDate)}</p>
        <p><span className="text-space-500">{t('Qoldiq')}:</span> {formatSum(b.debt)}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {[
          { id: 'cash', label: 'Naqd', icon: Banknote },
          { id: 'card', label: 'Karta (terminal)', icon: CreditCard },
        ].map((m) => (
          <button
            type="button"
            key={m.id}
            onClick={() => setMethod(m.id)}
            className={`p-3 rounded-xl border-2 flex items-center justify-center gap-2 text-sm font-medium ${
              method === m.id ? 'border-mars-500 bg-mars-600/10' : 'border-space-700 hover:border-space-600'
            }`}
          >
            <m.icon size={18} /> {t(m.label)}
          </button>
        ))}
      </div>
      <label className="block space-y-1">
        <span className="text-xs text-space-400">{t('Summa (so‘m)')}</span>
        <input type="number" min="1000" step="1000" className="input-field" value={amount} onChange={(e) => setAmount(e.target.value)} required />
      </label>
      <input className="input-field" placeholder={t('Izoh (ixtiyoriy)')} value={note} onChange={(e) => setNote(e.target.value)} />
      <button type="submit" disabled={saving} className="mars-btn w-full gap-2">
        {saving && <Loader2 size={18} className="animate-spin" />} {t('Qabul qilish')}
      </button>
    </ModalShell>
  )
}
