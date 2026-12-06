import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Swords, Trophy, Coins, Zap, Target, ArrowRight, ShoppingBag } from 'lucide-react'
import { battleService, leaderboardService } from '../services'
import { StatCard, MarsCard, Avatar } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { getDirection } from '../utils/directions'
import { t } from '../i18n'

const RESULT = {
  win: { text: "G'alaba", cls: 'text-emerald-400' },
  loss: { text: "Mag'lubiyat", cls: 'text-red-400' },
  draw: { text: 'Durang', cls: 'text-amber-300' },
}

export default function UserDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [history, setHistory] = useState([])
  const [top, setTop] = useState([])
  const dir = getDirection(user?.direction)

  useEffect(() => {
    let alive = true
    Promise.allSettled([
      battleService.stats(),
      battleService.history({ limit: 5 }),
      leaderboardService.getByType('xp', user?.direction),
    ]).then(([s, h, l]) => {
      if (!alive) return
      if (s.status === 'fulfilled') setStats(s.value.data.stats)
      if (h.status === 'fulfilled') setHistory(h.value.data.battles || [])
      if (l.status === 'fulfilled') setTop((l.value.data.leaderboard || []).slice(0, 5))
    })
    return () => {
      alive = false
    }
  }, [user?.direction])

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      {/* Welcome */}
      <div className="relative overflow-hidden rounded-3xl border border-space-700 bg-gradient-to-br from-space-800 to-space-900 p-6 md:p-8">
        <div className="absolute right-0 top-0 w-72 h-72 rounded-full bg-mars-600/15 blur-3xl" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className={`text-sm font-semibold ${dir.text}`}>{t(dir.label)}</p>
            <h1 className="text-3xl font-bold tracking-tight mt-1">{t('Salom,')} {user?.name?.split(' ')[0] || t('do‘st')}! 👋</h1>
            <p className="text-space-400 mt-1">{t('Bugun kim bilan bellashamiz? Battle o‘yna — coin va XP yig‘.')}</p>
          </div>
          <Link to="/user/battle" className="mars-btn gap-2 text-base px-8 py-4 rounded-2xl">
            <Swords size={20} /> {t('Battle boshlash')}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title={t('Coin balansi')} value={user?.coinBalance ?? 0} subtitle={t('Do‘konda sarflang')} icon={Coins} />
        <StatCard title={t('Tajriba')} value={`${user?.xp ?? 0} XP`} subtitle={t('Reyting: #{n}', { n: stats?.rank ?? '-' })} icon={Zap} />
        <StatCard title={t('G‘alabalar')} value={stats?.wins ?? 0} subtitle={`${stats?.total ?? 0} ta battle`} icon={Trophy} />
        <StatCard title={t('G‘alaba foizi')} value={`${stats?.winRate ?? 0}%`} subtitle={`${stats?.draws ?? 0} durang`} icon={Target} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <MarsCard className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">{t('Oxirgi battle\'lar')}</h2>
            <Link to="/user/battle" className="text-xs text-mars-400 hover:text-mars-300 flex items-center gap-1">
              {t('Barchasi')} <ArrowRight size={14} />
            </Link>
          </div>
          {history.length === 0 ? (
            <div className="text-center py-10">
              <Swords className="mx-auto text-space-600" size={40} />
              <p className="text-space-500 text-sm mt-3">{t('Hali battle o‘ynamagansiz.')}</p>
              <Link to="/user/battle" className="mars-btn-outline mt-4 text-sm px-4 py-2">{t('Birinchi battle')}</Link>
            </div>
          ) : (
            <div className="space-y-2">
              {history.map((b) => {
                const d = getDirection(b.direction)
                return (
                  <div key={b._id} className="flex items-center gap-3 p-3 rounded-xl bg-space-800/50 border border-space-700/50">
                    <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${d.color} flex items-center justify-center text-[11px] font-bold text-white`}>
                      {d.short}
                    </div>
                    <p className="flex-1 text-sm truncate">vs {b.opponent?.name || t('Raqib')}</p>
                    <span className="text-sm tabular-nums text-space-300">{b.myScore}:{b.opponentScore}</span>
                    <span className={`text-sm font-semibold w-24 text-right ${RESULT[b.result].cls}`}>{t(RESULT[b.result].text)}</span>
                  </div>
                )
              })}
            </div>
          )}
        </MarsCard>

        <MarsCard>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">TOP · {t(dir.label)}</h2>
            <Link to="/user/leaderboard" className="text-xs text-mars-400 hover:text-mars-300">{t('Reyting')}</Link>
          </div>
          <div className="space-y-2">
            {top.length === 0 && <p className="text-sm text-space-500 text-center py-6">{t('Hozircha bo‘sh')}</p>}
            {top.map((u) => (
              <div
                key={u._id}
                className={`flex items-center gap-3 p-2.5 rounded-xl border ${
                  u._id === user?._id ? 'border-mars-600/50 bg-mars-600/10' : 'border-space-700/50 bg-space-800/50'
                }`}
              >
                <span className={`w-6 text-center text-sm font-bold ${u.rank <= 3 ? 'text-amber-400' : 'text-space-400'}`}>{u.rank}</span>
                <Avatar name={u.name} src={u.avatar} size="w-8 h-8" />
                <span className="flex-1 text-sm truncate">{u.name}</span>
                <span className="text-xs font-semibold text-sky-300">{u.xp} XP</span>
              </div>
            ))}
          </div>
        </MarsCard>
      </div>

      <Link to="/user/shop">
        <MarsCard className="flex items-center gap-4 mt-2">
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
            <ShoppingBag size={22} />
          </div>
          <div className="flex-1">
            <p className="font-semibold">{t('Coinlaringizni sarflang')}</p>
            <p className="text-sm text-space-400">{t('Battle\'da yutgan coinlar evaziga do‘kondan sovg‘a oling')}</p>
          </div>
          <ArrowRight className="text-space-400" />
        </MarsCard>
      </Link>
    </motion.div>
  )
}
