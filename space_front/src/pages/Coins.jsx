import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Coins as CoinsIcon, ArrowLeft, History, PlusCircle, Crown, Package } from 'lucide-react'
import { coinService } from '../services'
import { toast } from 'react-hot-toast'
import { MarsCard, Badge, formatDate } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { t } from '../i18n'

export default function Coins() {
  const { user } = useAuth()
  const [balance, setBalance] = useState(user?.coinBalance ?? 0)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let isMounted = true
    const load = async () => {
      setLoading(true)
      try {
        const [bRes, tRes] = await Promise.allSettled([
          coinService.getBalance(),
          coinService.getTransactions(),
        ])
        if (!isMounted) return
        if (bRes.status === 'fulfilled' && bRes.value?.data?.coinBalance !== undefined) {
          setBalance(bRes.value.data.coinBalance)
        }
        if (tRes.status === 'fulfilled' && Array.isArray(tRes.value?.data?.transactions)) {
          setTransactions(tRes.value.data.transactions)
        } else if (tRes.status === 'fulfilled' && Array.isArray(tRes.value?.data)) {
          setTransactions(tRes.value.data)
        }
      } catch (err) {
        // Fallback default transactions
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    load()
    return () => {
      isMounted = false
    }
  }, [user])

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{t('Coinlarim')}</h1>
          <p className="text-space-400">{t('Balans va tranzaksiyalar tarixi')}</p>
        </div>
      </div>

      <MarsCard className="text-center p-8">
        <div className="text-space-400 text-sm uppercase tracking-wider mb-2">{t('Jami balans')}</div>
        <div className="text-5xl font-bold text-mars-gradient mb-4">{balance} coin</div>
        <div className="flex justify-center gap-3">
          <Link to="/user/battle" className="mars-btn px-6 py-3">{t('Battle o‘ynab coin yig‘ish')}</Link>
          <Link to="/user/shop" className="px-6 py-3 rounded-xl bg-space-800 border border-space-700 text-white hover:bg-space-700 transition-colors">
            {t('Do‘konga o‘tish')}
          </Link>
        </div>
      </MarsCard>

      <MarsCard>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">{t('Tranzaksiyalar')}</h2>
        </div>
        <div className="space-y-3">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-space-800/50 border border-space-700/50">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-space-700" />
                    <div className="flex-1">
                      <div className="h-4 w-3/4 skeleton" />
                      <div className="h-4 w-1/2 skeleton mt-2" />
                    </div>
                  </div>
                  <div className="h-4 w-20 skeleton" />
                </div>
              ))}
            </div>
          ) : transactions.length > 0 ? (
            transactions.map((tt, idx) => (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(idx, 10) * 0.03 }} key={tt._id || tt.id || idx} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-space-800/50 border border-space-700/50">
                <div className="flex items-center gap-3 min-w-0">
                  <TxIcon tx={tt} />
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate">{tt.item?.kind === 'premium' ? 'ProLine Premium 👑' : tt.description || t('Tranzaksiya')}</p>
                    <p className="text-xs text-space-500">{formatDate(tt.createdAt || new Date().toISOString())}</p>
                  </div>
                </div>
                <span className={`font-medium ${tt.type === 'earn' ? 'text-green-400' : 'text-mars-400'}`}>
                  {tt.type === 'earn' ? '+' : '-'}{tt.amount || 0} coin
                </span>
              </motion.div>
            ))
          ) : (
            <div className="text-center py-8 text-space-500 text-sm">
              {t('Tranzaksiya tarixi yo‘q.')}
            </div>
          )}
        </div>
      </MarsCard>
    </motion.div>
  )
}

// Do'kon xaridi — mahsulot rasmi, Premium — toj, qolganlari — oddiy belgi
function TxIcon({ tx }) {
  if (tx.item?.kind === 'shop') {
    return (
      <div className="w-12 h-12 rounded-xl overflow-hidden bg-space-700 border border-space-600 shrink-0 flex items-center justify-center">
        {tx.item.image ? <img src={tx.item.image} alt={tx.item.name} className="w-full h-full object-cover" loading="lazy" /> : <Package size={20} className="text-space-400" />}
      </div>
    )
  }
  if (tx.item?.kind === 'premium') {
    return (
      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-700 text-white shrink-0 flex items-center justify-center shadow-lg shadow-amber-900/30">
        <Crown size={22} fill="currentColor" />
      </div>
    )
  }
  return (
    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs shrink-0 ${tx.type === 'earn' ? 'bg-green-500/20 text-green-400' : 'bg-mars-600/20 text-mars-400'}`}>
      {tx.type === 'earn' ? <CoinsIcon size={14} /> : <ArrowLeft size={14} />}
    </div>
  )
}
