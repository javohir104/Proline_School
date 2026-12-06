import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Users, Swords, HelpCircle, Activity, PackageCheck, GraduationCap, Coins, Bot, ArrowRight } from 'lucide-react'
import { adminService } from '../services'
import { MarsCard, StatCard } from '../components/ui'
import { DIRECTIONS, getDirection } from '../utils/directions'
import { useAuth } from '../context/AuthContext'
import { t } from '../i18n'

export default function AdminDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [battles, setBattles] = useState([])

  useEffect(() => {
    let alive = true
    Promise.allSettled([adminService.getStats(), adminService.getBattles({ limit: 10 })]).then(([s, b]) => {
      if (!alive) return
      if (s.status === 'fulfilled') setStats(s.value.data.stats)
      if (b.status === 'fulfilled') setBattles(b.value.data.battles || [])
    })
    return () => {
      alive = false
    }
  }, [])

  const totalUsers = stats?.totalUsers || 0

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl p-6 md:p-8 bg-gradient-to-br from-mars-600 via-mars-800 to-space-800">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute right-24 -bottom-20 w-48 h-48 rounded-full bg-white/5" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <p className="text-white/80 text-sm">{t('Xush kelibsiz,')}</p>
            <h1 className="text-3xl font-extrabold text-white">{user?.name || t('Admin')} 👋</h1>
            <p className="text-white/75 mt-1">{t('ProLine boshqaruv paneli')}</p>
          </div>
          {stats?.pendingOrders > 0 ? (
            <Link to="/admin/orders" className="flex items-center gap-3 px-5 py-4 rounded-2xl bg-white text-space-900 font-semibold shadow-xl hover:scale-[1.02] transition-transform">
              <PackageCheck className="text-mars-600" />
              {t('{n} ta yangi buyurtma', { n: stats.pendingOrders })}
              <ArrowRight size={18} />
            </Link>
          ) : (
            <span className="px-5 py-3 rounded-2xl bg-white/15 text-white text-sm">{t('Yangi buyurtma yo‘q ✓')}</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title={t('O‘quvchilar')} value={totalUsers} subtitle={`${stats?.totalTeachers ?? 0} ta ustoz`} icon={Users} />
        <StatCard title={t('Battle\'lar')} value={stats?.totalBattles ?? 0} subtitle={`${stats?.activeBattles ?? 0} ta hozir faol`} icon={Swords} />
        <StatCard title={t('O‘quvchilardagi coin')} value={stats?.totalCoins ?? 0} subtitle={`${stats?.completedOrders ?? 0} ta mahsulot berilgan`} icon={Coins} />
        <StatCard title={t('Savollar')} value={stats?.totalQuestions ?? 0} subtitle={t('{n} ta bot o‘yini', { n: stats?.botBattles ?? 0 })} icon={HelpCircle} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { to: '/admin/orders', icon: PackageCheck, label: 'Buyurtmalar', cls: 'from-amber-500/20 text-amber-300' },
          { to: '/admin/shop', icon: Coins, label: 'Mahsulot qo‘shish', cls: 'from-mars-500/20 text-mars-300' },
          { to: '/admin/teachers', icon: GraduationCap, label: 'Ustozlar', cls: 'from-emerald-500/20 text-emerald-300' },
          { to: '/admin/questions', icon: Bot, label: 'Battle savollari', cls: 'from-sky-500/20 text-sky-300' },
        ].map((a) => (
          <Link key={a.to} to={a.to} className={`group flex items-center gap-3 p-4 rounded-2xl border border-space-700 bg-gradient-to-br ${a.cls} to-transparent hover:border-space-500 transition-colors`}>
            <a.icon size={22} />
            <span className="font-semibold text-white flex-1">{t(a.label)}</span>
            <ArrowRight size={16} className="opacity-0 group-hover:opacity-100 transition-opacity" />
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <MarsCard>
          <h2 className="font-semibold mb-4">{t('Yo‘nalishlar bo‘yicha o‘quvchilar')}</h2>
          <div className="space-y-4">
            {DIRECTIONS.map((d) => {
              const count = stats?.usersByDirection?.[d.id] || 0
              const pct = totalUsers ? Math.round((count / totalUsers) * 100) : 0
              return (
                <div key={d.id}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className={d.text}>{t(d.label)}</span>
                    <span className="text-space-300">{count} · {pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-space-700 overflow-hidden">
                    <div className={`h-full bg-gradient-to-r ${d.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
          <Link to="/admin/questions" className="mars-btn-outline w-full mt-6 text-sm py-2.5">{t('Savollarni boshqarish')}</Link>
        </MarsCard>

        <MarsCard className="lg:col-span-2">
          <h2 className="font-semibold mb-4 flex items-center gap-2"><Activity size={18} className="text-mars-400" /> {t('Oxirgi battle\'lar')}</h2>
          {battles.length === 0 ? (
            <p className="text-sm text-space-500 text-center py-10">{t('Hali battle bo‘lmagan')}</p>
          ) : (
            <div className="space-y-2">
              {battles.map((b) => {
                const d = getDirection(b.direction)
                const [p1, p2] = b.players
                return (
                  <div key={b._id} className="flex items-center gap-3 p-3 rounded-xl bg-space-800/50 border border-space-700/50 text-sm">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${d.bg} ${d.text}`}>{t(d.label)}</span>
                    <span className="flex-1 truncate">
                      {p1?.user?.name || '—'} <span className="text-space-500">vs</span> {b.isBot ? t('🤖 ProBot') : p2?.user?.name || '...'}
                    </span>
                    <span className="tabular-nums text-space-300">{p1?.score ?? 0}:{p2?.score ?? 0}</span>
                    <span className="text-xs text-space-400 w-20 text-right">
                      {{ waiting: 'kutmoqda', active: 'faol', finished: 'tugagan', cancelled: 'bekor' }[b.status]}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </MarsCard>
      </div>
    </motion.div>
  )
}
