import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Swords, Trophy, Zap, Clock, Target, Loader2, Coins, Bot } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { battleService } from '../services'
import { useAuth } from '../context/AuthContext'
import { DIRECTIONS, getDirection } from '../utils/directions'
import { MarsCard, StatCard } from '../components/ui'
import { t, errorText, getLocale } from '../i18n'
import { confirmDialog } from '../components/ConfirmDialog'

const RESULT_LABEL = {
  win: { text: "G'alaba", cls: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/40' },
  loss: { text: "Mag'lubiyat", cls: 'text-red-400 bg-red-500/15 border-red-500/40' },
  draw: { text: 'Durang', cls: 'text-amber-300 bg-amber-500/15 border-amber-500/40' },
}

export default function Battle() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [direction, setDirection] = useState(user?.direction || 'math')
  const [stats, setStats] = useState(null)
  const [history, setHistory] = useState([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    if (user?.direction) setDirection(user.direction)
  }, [user?.direction])

  useEffect(() => {
    let alive = true
    Promise.allSettled([battleService.stats(), battleService.history({ limit: 8 })]).then(([s, h]) => {
      if (!alive) return
      if (s.status === 'fulfilled') setStats(s.value.data.stats)
      if (h.status === 'fulfilled') setHistory(h.value.data.battles || [])
    })
    return () => {
      alive = false
    }
  }, [])

  const startBattle = async (mode = 'player') => {
    const ok = await confirmDialog({
      title: 'Rostdan ham boshlamoqchimisiz?',
      message: mode === 'bot'
        ? t('{subject} fanidan bot bilan mashq boshlanadi.', { subject: t(getDirection(direction).label) })
        : t('{subject} fanidan raqib qidiriladi. 5 savol, har biriga 20 soniya.', { subject: t(getDirection(direction).label) }),
      confirmText: 'Boshlash',
    })
    if (!ok) return
    setSearching(mode)
    try {
      const res = mode === 'bot' ? await battleService.bot(direction) : await battleService.find(direction)
      navigate(`/user/battle/${res.data.battleId}`)
    } catch (err) {
      toast.error(errorText(err, 'Battle boshlashda xatolik'))
      setSearching(false)
    }
  }

  const selected = getDirection(direction)

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-space-700 bg-gradient-to-br from-space-800 via-space-800 to-mars-900/40 p-6 md:p-10">
        <div className="absolute -right-10 -top-10 w-64 h-64 rounded-full bg-mars-600/20 blur-3xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-mars-600/20 border border-mars-600/40 text-mars-300 text-xs font-semibold mb-4">
              <Swords size={14} /> {t('1 vs 1 Battle')}
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              {t('Bilimingni sina,')} <span className="text-mars-gradient">{t('raqibni yeng!')}</span>
            </h1>
            <p className="text-space-400 mt-3">
              {t('O‘z faningni tanla va boshqa o‘quvchi bilan bellash. 5 ta savol, har biriga 20 soniya. Tez va to‘g‘ri javob ko‘proq ball beradi.')}
            </p>
            <div className="flex flex-wrap gap-4 mt-5 text-sm text-space-300">
              <span className="flex items-center gap-1.5"><Target size={16} className="text-mars-400" /> {t('5 savol')}</span>
              <span className="flex items-center gap-1.5"><Clock size={16} className="text-mars-400" /> {t('20 soniya')}</span>
              <span className="flex items-center gap-1.5"><Coins size={16} className="text-amber-400" /> {t('G‘olibga +20 coin')}</span>
              <span className="flex items-center gap-1.5"><Zap size={16} className="text-sky-400" /> {t('+30 XP')}</span>
            </div>
          </div>
          <div className="flex flex-col gap-3 shrink-0">
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => startBattle('player')}
              disabled={!!searching}
              className="mars-btn text-lg px-10 py-5 rounded-2xl gap-3"
            >
              {searching === 'player' ? <Loader2 className="animate-spin" size={22} /> : <Swords size={22} />}
              {searching === 'player' ? t('Qidirilmoqda...') : t('{subject}: raqib bilan', { subject: t(selected.label) })}
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => startBattle('bot')}
              disabled={!!searching}
              className="mars-btn-outline px-10 py-4 rounded-2xl gap-3"
            >
              {searching === 'bot' ? <Loader2 className="animate-spin" size={20} /> : <Bot size={20} />}
              {t('Bot bilan mashq')}
            </motion.button>
            <p className="text-[11px] text-space-500 text-center">{t('Botdan yutsangiz: +5 coin, +10 XP')}</p>
          </div>
        </div>
      </div>

      {/* Direction picker */}
      <div>
        <h2 className="text-lg font-semibold mb-3">{t('Fanni tanlang')}</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {DIRECTIONS.map((d) => {
            const active = d.id === direction
            const waiting = stats?.waiting?.[d.id] || 0
            return (
              <motion.button
                key={d.id}
                whileHover={{ y: -3 }}
                onClick={() => setDirection(d.id)}
                className={`text-left p-5 rounded-2xl border transition-colors ${
                  active ? `${d.ring} ${d.bg}` : 'border-space-700 bg-space-800/50 hover:border-space-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${d.color} flex items-center justify-center font-extrabold text-white`}>
                    {d.short}
                  </div>
                  {user?.direction === d.id && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-space-700 text-space-300">{t('Mening kursim')}</span>
                  )}
                </div>
                <p className="font-bold text-lg mt-3">{t(d.label)}</p>
                <p className="text-sm text-space-400">{t(d.description)}</p>
                <p className={`text-xs mt-3 ${waiting ? 'text-emerald-400' : 'text-space-500'}`}>
                  {waiting ? t('{n} ta o‘yinchi raqib kutmoqda', { n: waiting }) : t('Hozir kutayotgan raqib yo‘q')}
                </p>
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title={t('G‘alabalar')} value={stats?.wins ?? 0} subtitle={`${stats?.total ?? 0} ta battle`} icon={Trophy} />
        <StatCard title={t('Mag‘lubiyatlar')} value={stats?.losses ?? 0} subtitle={`${stats?.draws ?? 0} ta durang`} icon={Swords} />
        <StatCard title={t('G‘alaba foizi')} value={`${stats?.winRate ?? 0}%`} subtitle={t('Umumiy natija')} icon={Target} />
        <StatCard title={t('Reyting o‘rni')} value={`#${stats?.rank ?? '-'}`} subtitle={`${stats?.xp ?? 0} XP`} icon={Zap} />
      </div>

      {/* History */}
      <MarsCard>
        <h2 className="text-lg font-semibold mb-4">{t('Oxirgi battle\'lar')}</h2>
        {history.length === 0 ? (
          <p className="text-center text-space-500 text-sm py-8">{t('Hali battle o‘ynamagansiz. Birinchisini boshlang!')}</p>
        ) : (
          <div className="space-y-2">
            {history.map((b) => {
              const d = getDirection(b.direction)
              const r = RESULT_LABEL[b.result]
              return (
                <div key={b._id} className="flex items-center gap-3 p-3 rounded-xl bg-space-800/50 border border-space-700/50">
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${d.color} flex items-center justify-center text-xs font-bold text-white shrink-0`}>
                    {d.short}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">vs {b.isBot ? t('🤖 ProBot') : b.opponent?.name || t('Raqib')}</p>
                    <p className="text-xs text-space-500">{new Date(b.finishedAt).toLocaleString(getLocale())}</p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums text-space-300">
                    {b.myScore} : {b.opponentScore}
                  </span>
                  <span className={`text-xs px-2.5 py-1 rounded-full border font-semibold ${r.cls}`}>{t(r.text)}</span>
                </div>
              )
            })}
          </div>
        )}
      </MarsCard>
    </motion.div>
  )
}
