import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, X, Loader2, Package, Coins, Clock } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { adminService } from '../services'
import { Avatar } from '../components/ui'
import { getDirection } from '../utils/directions'
import { t, errorText, getLocale } from '../i18n'

const TABS = [
  { id: 'pending', label: 'Yangi' },
  { id: 'completed', label: 'Berilgan' },
  { id: 'rejected', label: 'Rad etilgan' },
  { id: '', label: 'Hammasi' },
]

const STATUS = {
  pending: { text: 'Kutilmoqda', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  completed: { text: 'Berildi', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  rejected: { text: 'Rad etildi', cls: 'bg-red-500/15 text-red-300 border-red-500/40' },
}

export default function AdminOrders() {
  const [tab, setTab] = useState('pending')
  const [data, setData] = useState({ orders: null, pendingCount: 0 })
  const [busy, setBusy] = useState({})

  const load = useCallback(async () => {
    try {
      const res = await adminService.getOrders({ status: tab || undefined })
      setData({ orders: res.data.orders || [], pendingCount: res.data.pendingCount || 0 })
    } catch (err) {
      toast.error(errorText(err, 'Yuklab bo‘lmadi'))
      setData((d) => ({ ...d, orders: [] }))
    }
  }, [tab])

  useEffect(() => {
    setData((d) => ({ ...d, orders: null }))
    load()
    const tt = setInterval(load, 15000)
    return () => clearInterval(tt)
  }, [load])

  const act = async (order, action) => {
    let note = ''
    if (action === 'reject') {
      note = window.prompt(t('Rad etish sababi (ixtiyoriy, o‘quvchi ko‘radi):'), '') ?? null
      if (note === null) return
    }
    setBusy((b) => ({ ...b, [order._id]: action }))
    try {
      if (action === 'approve') await adminService.approveOrder(order._id)
      else await adminService.rejectOrder(order._id, note)
      toast.success(action === 'approve' ? t('Qabul qilindi — mahsulotni o‘quvchiga bering') : t('Rad etildi, coin qaytarildi'))
      window.dispatchEvent(new Event('orders-changed'))
      await load()
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    } finally {
      setBusy((b) => ({ ...b, [order._id]: null }))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('Buyurtmalar')}</h1>
        <p className="text-space-400 text-sm">{t('O‘quvchi sotib olganda coin band qilinadi. Qabul qilsangiz — mahsulot beriladi, rad etsangiz — coin qaytadi.')}</p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {TABS.map((tt) => (
          <button
            key={tt.id || 'all'}
            onClick={() => setTab(tt.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium border flex items-center gap-2 transition-colors ${
              tab === tt.id ? 'bg-mars-600 border-mars-600 text-white' : 'border-space-700 text-space-300 hover:text-white'
            }`}
          >
            {t(tt.label)}
            {tt.id === 'pending' && data.pendingCount > 0 && (
              <span className="px-1.5 min-w-[20px] h-5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center">{data.pendingCount}</span>
            )}
          </button>
        ))}
      </div>

      {!data.orders ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-mars-500" size={30} /></div>
      ) : data.orders.length === 0 ? (
        <div className="glass-card p-14 text-center">
          <Package className="mx-auto text-space-600" size={44} />
          <p className="text-space-400 mt-3">{tab === 'pending' ? t('Yangi buyurtma yo‘q') : t('Buyurtma yo‘q')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {data.orders.map((o) => {
              const d = getDirection(o.user?.direction)
              const s = STATUS[o.status] || STATUS.pending
              return (
                <motion.div
                  key={o._id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 40 }}
                  className="glass-card p-4 flex flex-col md:flex-row md:items-center gap-4"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-16 h-16 rounded-xl bg-space-700 overflow-hidden shrink-0 flex items-center justify-center">
                      {o.product?.image ? <img src={o.product.image} alt="" className="w-full h-full object-cover" /> : <Package className="text-space-500" />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{o.product?.name || o.productName || t('Mahsulot')}</p>
                      <p className="text-sm text-amber-300 flex items-center gap-1"><Coins size={14} /> {o.price} coin</p>
                      <p className="text-xs text-space-500 flex items-center gap-1 mt-0.5"><Clock size={12} /> {new Date(o.createdAt).toLocaleString(getLocale())}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 md:w-64 min-w-0">
                    <Avatar name={o.user?.name} user={o.user} size="w-10 h-10" online={false} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate flex items-center gap-1.5">
                        {o.user?.name || t('O‘quvchi')}
                        {o.user?.premiumUntil && new Date(o.user.premiumUntil) > new Date() && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">PREMIUM</span>
                        )}
                      </p>
                      <p className={`text-xs ${d.text}`}>{t(d.label)}</p>
                    </div>
                  </div>

                  {o.status === 'pending' ? (
                    <div className="flex gap-2 md:w-auto">
                      <button
                        onClick={() => act(o, 'reject')}
                        disabled={!!busy[o._id]}
                        className="flex-1 md:flex-none h-11 px-4 rounded-xl bg-red-500/15 text-red-400 hover:bg-red-500/25 font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
                        title={t('Rad etish')}
                      >
                        {busy[o._id] === 'reject' ? <Loader2 size={18} className="animate-spin" /> : <X size={20} />}
                        <span className="md:hidden lg:inline">{t('Rad etish')}</span>
                      </button>
                      <button
                        onClick={() => act(o, 'approve')}
                        disabled={!!busy[o._id]}
                        className="flex-1 md:flex-none h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
                        title={t('Qabul qilish')}
                      >
                        {busy[o._id] === 'approve' ? <Loader2 size={18} className="animate-spin" /> : <Check size={20} />}
                        <span className="md:hidden lg:inline">{t('Qabul qilish')}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="text-right">
                      <span className={`inline-block text-xs px-3 py-1 rounded-full border font-semibold ${s.cls}`}>{t(s.text)}</span>
                      {o.reviewedBy?.name && <p className="text-[11px] text-space-500 mt-1">{o.reviewedBy.name}</p>}
                      {o.note && <p className="text-[11px] text-space-400 mt-0.5 max-w-[200px] truncate">“{o.note}”</p>}
                    </div>
                  )}
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
