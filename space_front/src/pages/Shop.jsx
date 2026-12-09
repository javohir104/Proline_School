import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Coins, X, Package, Loader2, Clock, CheckCircle2, XCircle, ShoppingBag, Lock } from 'lucide-react'
import useBilling from '../hooks/useBilling'
import PayModal from '../components/PayModal'
import { formatSum } from '../utils/schedule'
import { toast } from 'react-hot-toast'
import { shopService } from '../services'
import { useAuth } from '../context/AuthContext'
import { t, errorText, getLocale } from '../i18n'
import { confirmDialog } from '../components/ConfirmDialog'

const STATUS = {
  pending: { text: 'Admin ko‘rib chiqmoqda', icon: Clock, cls: 'text-amber-300 bg-amber-500/15 border-amber-500/40' },
  completed: { text: 'Berildi', icon: CheckCircle2, cls: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/40' },
  rejected: { text: 'Rad etildi · coin qaytarildi', icon: XCircle, cls: 'text-red-300 bg-red-500/15 border-red-500/40' },
}

export default function Shop() {
  const { user, refreshUser } = useAuth()
  const [products, setProducts] = useState(null)
  const [orders, setOrders] = useState([])
  const [selected, setSelected] = useState(null)
  const [buying, setBuying] = useState(false)
  const [paying, setPaying] = useState(false)
  const { billing } = useBilling({ enabled: user?.role === 'user' })
  const locked = Boolean(billing?.shopBlocked)

  const load = useCallback(async () => {
    const [p, o] = await Promise.allSettled([shopService.getProducts(), shopService.getPurchases()])
    setProducts(p.status === 'fulfilled' ? p.value.data.products || [] : [])
    if (o.status === 'fulfilled') setOrders(o.value.data.purchases || [])
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const balance = user?.coinBalance ?? 0

  const buy = async () => {
    if (balance < selected.price) {
      toast.error(t('Coin yetarli emas. Battle o‘ynab coin yig‘ing!'))
      return
    }
    const product = selected
    let res = null
    setBuying(true)
    const ok = await confirmDialog({
      title: 'Rostdan ham sotib olmoqchimisiz?',
      message: t('{name} — {price} coin. Tasdiqlash uchun profil parolingizni kiriting.', { name: product.name, price: product.price }),
      password: true,
      confirmText: 'Sotib olish',
      onConfirm: async (password) => {
        res = await shopService.buy(product._id, password)
      },
    })
    setBuying(false)
    if (!ok) return
    toast.success(res?.data?.message || t('So‘rov adminga yuborildi'))
    setSelected(null)
    await Promise.all([refreshUser(), load()]).catch(() => {})
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('Do‘kon')}</h1>
          <p className="text-space-400">{t('Coinlaringizga sovg‘a oling. Admin tasdiqlagach beriladi.')}</p>
        </div>
        <span className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold self-start">
          <Coins size={18} /> {balance} coin
        </span>
      </div>

      {locked ? (
        <div className="glass-card p-10 md:p-14 text-center border border-red-500/40">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-red-500/15 text-red-300 flex items-center justify-center"><Lock size={30} /></div>
          <p className="text-xl font-bold mt-4">{t('Do‘kon vaqtincha yopiq')}</p>
          <p className="text-space-400 mt-1 max-w-md mx-auto">{t('Oylik to‘lov muddatidan 2 kun o‘tdi. To‘lovni amalga oshirsangiz, do‘kon darhol ochiladi.')}</p>
          <button onClick={() => setPaying(true)} className="mars-btn mt-5 px-6">{t('{sum} to‘lash', { sum: formatSum(billing.debt) })}</button>
        </div>
      ) : !products ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-mars-500" size={30} /></div>
      ) : products.length === 0 ? (
        <div className="glass-card p-14 text-center">
          <ShoppingBag className="mx-auto text-space-600" size={48} />
          <p className="text-space-300 mt-3 font-medium">{t('Hozircha do‘konda mahsulot yo‘q')}</p>
          <p className="text-space-500 text-sm">{t('Tez orada qo‘shiladi — coin yig‘ishda davom eting!')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
          {products.map((p) => {
            const soldOut = p.stock <= 0
            const affordable = balance >= p.price
            return (
              <motion.button
                key={p._id}
                whileHover={{ y: soldOut ? 0 : -5 }}
                onClick={() => !soldOut && setSelected(p)}
                className={`glass-card overflow-hidden text-left flex flex-col ${soldOut ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="relative aspect-square bg-space-700/50">
                  {p.image ? <img src={p.image} alt={p.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-space-600"><Package size={44} /></div>}
                  {soldOut && <span className="absolute inset-0 bg-black/60 flex items-center justify-center font-bold">{t('Qolmagan')}</span>}
                </div>
                <div className="p-3 md:p-4 flex-1 flex flex-col">
                  <p className="font-semibold leading-snug">{p.name}</p>
                  {p.description && <p className="text-xs text-space-400 mt-1 line-clamp-2">{t(p.description)}</p>}
                  <div className="mt-auto pt-3 flex items-center justify-between">
                    <span className={`flex items-center gap-1 font-bold ${affordable ? 'text-amber-300' : 'text-space-500'}`}>
                      <Coins size={15} /> {p.price}
                    </span>
                    {!soldOut && <span className="text-[11px] text-space-500">{p.stock} dona</span>}
                  </div>
                </div>
              </motion.button>
            )
          })}
        </div>
      )}

      {orders.length > 0 && (
        <div className="glass-card p-5">
          <h2 className="font-semibold mb-4">{t('Mening buyurtmalarim')}</h2>
          <div className="space-y-2">
            {orders.map((o) => {
              const s = STATUS[o.status] || STATUS.pending
              const Icon = s.icon
              return (
                <div key={o._id} className="flex items-center gap-3 p-3 rounded-xl bg-space-800/50 border border-space-700/50">
                  <div className="w-11 h-11 rounded-lg bg-space-700 overflow-hidden shrink-0 flex items-center justify-center">
                    {o.product?.image ? <img src={o.product.image} alt="" className="w-full h-full object-cover" /> : <Package size={18} className="text-space-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{o.product?.name || o.productName}</p>
                    <p className="text-xs text-space-500">{new Date(o.createdAt).toLocaleString(getLocale())} · {o.price} coin</p>
                    {o.note && <p className="text-xs text-red-300/80 truncate">{t('Sabab:')} {o.note}</p>}
                  </div>
                  <span className={`text-[11px] md:text-xs px-2.5 py-1 rounded-full border font-semibold flex items-center gap-1 shrink-0 ${s.cls}`}>
                    <Icon size={13} /> <span className="hidden sm:inline">{t(s.text)}</span>
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <AnimatePresence>
        {paying && <PayModal billing={billing} onClose={() => setPaying(false)} />}
        {selected && !locked && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(null)} className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
            <motion.div
              initial={{ y: 40, scale: 0.97 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 40, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-space-800 border border-space-700 rounded-2xl overflow-hidden"
            >
              <div className="relative aspect-video bg-space-700">
                {selected.image ? <img src={selected.image} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><Package size={44} className="text-space-500" /></div>}
                <button onClick={() => setSelected(null)} className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/60 hover:bg-black"><X size={18} /></button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <p className="text-lg font-bold">{selected.name}</p>
                  {selected.description && <p className="text-sm text-space-400 mt-1">{t(selected.description)}</p>}
                </div>
                <div className="flex justify-between text-sm p-3 rounded-xl bg-space-900/50">
                  <span className="text-space-400">{t('Narxi')}</span>
                  <b className="text-amber-300">{selected.price} coin</b>
                </div>
                <div className="flex justify-between text-sm px-3">
                  <span className="text-space-400">{t('Sotib olgandan keyin')}</span>
                  <b className={balance - selected.price < 0 ? 'text-red-400' : ''}>{balance - selected.price} coin</b>
                </div>
                <p className="text-xs text-space-500">{t('So‘rov adminga boradi. Rad etilsa coin to‘liq qaytariladi.')}</p>
                <button onClick={buy} disabled={buying || balance < selected.price} className="mars-btn w-full gap-2">
                  {buying && <Loader2 size={18} className="animate-spin" />}
                  {balance < selected.price ? t('Coin yetarli emas') : t('Sotib olish')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
