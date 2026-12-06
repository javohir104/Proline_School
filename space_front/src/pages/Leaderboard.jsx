import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Trophy, Coins, Zap, Loader2 } from 'lucide-react'
import { leaderboardService } from '../services'
import { MarsCard, Avatar } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { DIRECTIONS, getDirection } from '../utils/directions'
import { t } from '../i18n'

const TYPES = [
  { id: 'xp', label: 'XP', icon: Zap, value: (u) => `${u.xp ?? 0} XP` },
  { id: 'wins', label: 'G‘alabalar', icon: Trophy, value: (u) => t('{n} g‘alaba', { n: u.battleStats?.wins ?? 0 }) },
  { id: 'coins', label: 'Coin', icon: Coins, value: (u) => `${u.coinBalance ?? 0} coin` },
]

const PODIUM = {
  1: 'bg-amber-500 text-black shadow-lg shadow-amber-500/30',
  2: 'bg-slate-300 text-black',
  3: 'bg-amber-700 text-white',
}

export default function Leaderboard() {
  const { user } = useAuth()
  const [type, setType] = useState('xp')
  const [direction, setDirection] = useState('')
  const [ranking, setRanking] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    leaderboardService
      .getByType(type, direction)
      .then((res) => alive && setRanking(res.data?.leaderboard || []))
      .catch(() => alive && setRanking([]))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [type, direction])

  const current = TYPES.find((tt) => tt.id === type)
  const podium = [2, 1, 3].map((r) => ranking.find((u) => u.rank === r)).filter(Boolean)

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('Reyting')}</h1>
        <p className="text-space-400">{t('ProLine o‘quvchilarining eng yaxshilari')}</p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex gap-2 flex-wrap">
          {TYPES.map((tt) => {
            const Icon = tt.icon
            return (
              <button
                key={tt.id}
                onClick={() => setType(tt.id)}
                className={`flex items-center px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                  type === tt.id
                    ? 'bg-mars-600 text-white'
                    : 'bg-space-800 text-space-300 hover:bg-space-700 hover:text-white border border-space-700/50'
                }`}
              >
                <Icon size={16} className="mr-1.5" />
                {t(tt.label)}
              </button>
            )
          })}
        </div>
        <div className="flex gap-2 flex-wrap">
          {[{ id: '', label: 'Barchasi' }, ...DIRECTIONS].map((d) => (
            <button
              key={d.id || 'all'}
              onClick={() => setDirection(d.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                direction === d.id
                  ? d.id
                    ? `${d.ring} ${d.bg} ${d.text}`
                    : 'border-white/40 bg-white/10 text-white'
                  : 'border-space-700 text-space-400 hover:text-white'
              }`}
            >
              {t(d.label)}
            </button>
          ))}
        </div>
      </div>

      <MarsCard>
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-mars-500" size={32} />
          </div>
        ) : ranking.length === 0 ? (
          <p className="text-center text-space-500 py-16">{t('Hozircha reytingda hech kim yo‘q')}</p>
        ) : (
          <>
            <div className="flex justify-center items-end gap-3 md:gap-8 pb-8 border-b border-space-700/50 pt-2">
              {podium.map((u) => (
                <div
                  key={u._id}
                  className={`flex flex-col items-center p-3 md:p-4 rounded-2xl w-28 md:w-36 ${
                    u.rank === 1 ? 'bg-mars-600/10 border-2 border-mars-600/50 -translate-y-3' : 'bg-space-800/40 border border-space-700'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold mb-2 ${PODIUM[u.rank]}`}>
                    {u.rank}
                  </div>
                  <Avatar name={u.name} src={u.avatar} user={u} size="w-12 h-12" online={false} />
                  <p className="font-semibold text-sm mt-2 text-center truncate w-full">{u.name}</p>
                  <p className="text-mars-400 font-semibold text-xs mt-0.5">{current.value(u)}</p>
                </div>
              ))}
            </div>

            <div className="divide-y divide-space-700/50 mt-2">
              {ranking.map((u) => {
                const d = getDirection(u.direction)
                const isMe = u._id === user?._id
                return (
                  <div
                    key={u._id}
                    className={`flex items-center gap-3 py-3 px-2 rounded-xl ${isMe ? 'bg-mars-600/10' : ''}`}
                  >
                    <span className="w-8 text-center text-sm font-semibold text-space-400">#{u.rank}</span>
                    <Avatar name={u.name} src={u.avatar} user={u} size="w-9 h-9" online={false} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {u.name} {isMe && <span className="text-mars-400">(siz)</span>}
                      </p>
                      <p className={`text-xs ${d.text}`}>{t(d.label)}</p>
                    </div>
                    <span className="text-mars-400 text-sm font-semibold">{current.value(u)}</span>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </MarsCard>
    </motion.div>
  )
}
