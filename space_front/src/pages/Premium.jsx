import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Crown, Coins, CalendarCheck, Swords, Zap, BarChart3, Palette, Loader2, X, Check, Sparkles } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, AreaChart, Area, CartesianGrid } from 'recharts'
import { toast } from 'react-hot-toast'
import { premiumService } from '../services'
import { confirmDialog } from '../components/ConfirmDialog'
import { useAuth } from '../context/AuthContext'
import { Avatar } from '../components/ui'
import { FRAMES, PREMIUM_PRICE, isPremium } from '../utils/premium'
import { MONTHS } from '../utils/schedule'
import { t, errorText, getLocale } from '../i18n'

const PERKS = [
  { icon: CalendarCheck, title: 'Darsga kelganda 2 coin', text: 'Oddiy o‘quvchiga 1 coin, sizga — 2 coin' },
  { icon: Swords, title: 'Battle’da 1.5 barobar coin', text: 'G‘alaba va durang uchun ko‘proq coin' },
  { icon: Crown, title: 'Premium belgisi va ramka', text: 'Reyting va profilda toj va rangli ramka' },
  { icon: Zap, title: 'Buyurtmalar birinchi navbatda', text: 'Do‘kon buyurtmalaringiz admin ro‘yxatida tepada turadi' },
  { icon: BarChart3, title: 'Shaxsiy statistika', text: 'Davomat foizi, battle natijalari va coin grafigi' },
  { icon: Palette, title: 'Profilni bezash', text: 'Avatar ramkasining rangini o‘zingiz tanlaysiz' },
]

const daysLeft = (until) => Math.max(0, Math.ceil((new Date(until) - new Date()) / 86400000))

export default function Premium() {
  const { user, refreshUser } = useAuth()
  const [info, setInfo] = useState(null)
  const [confirm, setConfirm] = useState(false)
  const [buying, setBuying] = useState(false)
  const active = isPremium(user)
  const price = info?.price ?? PREMIUM_PRICE
  const days = info?.days ?? 30
  const balance = user?.coinBalance ?? 0

  useEffect(() => {
    premiumService.info().then((res) => setInfo(res.data.premium)).catch(() => {})
  }, [])

  const buy = async () => {
    let res = null
    setBuying(true)
    const ok = await confirmDialog({
      title: active ? 'Rostdan ham Premiumni uzaytirmoqchimisiz?' : 'Rostdan ham Premium sotib olmoqchimisiz?',
      message: t('{price} coin · {days} kun. Tasdiqlash uchun profil parolingizni kiriting.', { price, days }),
      password: true,
      confirmText: 'Sotib olish',
      onConfirm: async (password) => {
        res = await premiumService.buy(password)
      },
    })
    setBuying(false)
    if (!ok) return
    setInfo(res.data.premium)
    setConfirm(false)
    toast.success(t('ProLine Premium faollashtirildi 👑'))
    await refreshUser().catch(() => {})
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl p-6 md:p-8 bg-gradient-to-br from-amber-500 via-amber-600 to-orange-800">
        <Sparkles className="absolute right-6 top-6 text-white/20" size={80} />
        <div className="relative flex flex-col md:flex-row md:items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-black/20 flex items-center justify-center shrink-0"><Crown size={34} fill="currentColor" /></div>
          <div className="flex-1">
            <h1 className="text-2xl md:text-3xl font-extrabold">ProLine Premium</h1>
            {active ? (
              <p className="text-white/90 mt-1">
                {t('Faol: {date} gacha ({n} kun qoldi)', {
                  date: new Date(user.premiumUntil).toLocaleDateString(getLocale(), { day: 'numeric', month: 'long' }),
                  n: daysLeft(user.premiumUntil),
                })}
              </p>
            ) : (
              <p className="text-white/90 mt-1">{t('{price} coin · {days} kun', { price, days })}</p>
            )}
          </div>
          {user?.role === 'user' && (
            <button onClick={() => setConfirm(true)} className="px-6 py-3 rounded-xl bg-white text-amber-800 font-extrabold hover:bg-white/90 flex items-center gap-2 self-start md:self-auto">
              <Coins size={18} /> {active ? t('Muddatni uzaytirish') : t('{price} coinga olish', { price })}
            </button>
          )}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {PERKS.map((p) => (
          <div key={p.title} className={`glass-card p-5 flex gap-4 ${active ? 'border border-amber-500/30' : ''}`}>
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0"><p.icon size={20} /></div>
            <div>
              <p className="font-semibold flex items-center gap-1.5">{t(p.title)} {active && <Check size={15} className="text-emerald-400" />}</p>
              <p className="text-sm text-space-400 mt-0.5">{t(p.text)}</p>
            </div>
          </div>
        ))}
      </div>

      {active && <FramePicker />}
      {active && <PremiumStats />}

      <AnimatePresence>
        {confirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setConfirm(false)} className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
            <motion.div initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-space-800 border border-space-700 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold flex items-center gap-2"><Crown size={20} className="text-amber-300" /> Premium</h2>
                <button onClick={() => setConfirm(false)} className="p-2 rounded-lg hover:bg-space-700"><X size={20} /></button>
              </div>
              <div className="flex justify-between text-sm p-3 rounded-xl bg-space-900/50">
                <span className="text-space-400">{t('Narxi')}</span>
                <b className="text-amber-300">{price} coin · {t('{n} kun', { n: days })}</b>
              </div>
              <div className="flex justify-between text-sm px-3">
                <span className="text-space-400">{t('Sotib olgandan keyin')}</span>
                <b className={balance - price < 0 ? 'text-red-400' : ''}>{balance - price} coin</b>
              </div>
              {active && <p className="text-xs text-space-400">{t('Muddat hozirgi tugash sanasidan boshlab {n} kunga uzayadi.', { n: days })}</p>}
              <button onClick={buy} disabled={buying || balance < price} className="mars-btn w-full gap-2">
                {buying && <Loader2 size={18} className="animate-spin" />}
                {balance < price ? t('Coin yetarli emas') : t('Tasdiqlash')}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function FramePicker() {
  const { user, refreshUser } = useAuth()
  const [saving, setSaving] = useState(null)

  const choose = async (id) => {
    if (id === user.premiumFrame) return
    setSaving(id)
    try {
      await premiumService.setFrame(id)
      await refreshUser()
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setSaving(null)
    }
  }

  return (
    <div className="glass-card p-5">
      <h2 className="font-bold mb-4 flex items-center gap-2"><Palette size={18} className="text-amber-300" /> {t('Avatar ramkasi')}</h2>
      <div className="flex flex-wrap gap-4">
        {Object.entries(FRAMES).map(([id, f]) => (
          <button key={id} onClick={() => choose(id)} className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 ${user.premiumFrame === id ? 'border-amber-400 bg-amber-500/10' : 'border-space-700 hover:border-space-600'}`}>
            {saving === id ? (
              <div className="w-12 h-12 flex items-center justify-center"><Loader2 className="animate-spin" size={20} /></div>
            ) : (
              <Avatar name={user.name} src={user.avatar} user={{ ...user, premiumFrame: id }} size="w-12 h-12" />
            )}
            <span className={`text-xs font-semibold ${f.text}`}>{t(f.label)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

const tooltipStyle = { background: '#0d1422', border: '1px solid #1f2c47', borderRadius: 12, color: '#fff' }

function PremiumStats() {
  const [stats, setStats] = useState(null)

  const load = useCallback(() => premiumService.stats().then((res) => setStats(res.data.stats)).catch(() => setStats(false)), [])
  useEffect(() => {
    load()
  }, [load])

  if (stats === null) return <div className="flex justify-center py-10"><Loader2 className="animate-spin text-mars-500" size={28} /></div>
  if (!stats) return null

  const attendance = stats.attendance.map((a) => ({ ...a, name: t(MONTHS[Number(a.month.slice(5)) - 1]).slice(0, 3) }))
  const coins = stats.coins.map((c) => ({ ...c, name: Number(c.day.slice(8)) }))

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold flex items-center gap-2"><BarChart3 size={20} className="text-amber-300" /> {t('Shaxsiy statistika')}</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Tile label={t('Davomat')} value={stats.attendanceRate === null ? '—' : `${stats.attendanceRate}%`} />
        <Tile label={t('Kelgan darslar')} value={stats.lessonsAttended} />
        <Tile label={t('Battle g‘alaba foizi')} value={stats.battle.winRate === null ? '—' : `${stats.battle.winRate}%`} sub={t('{w} g‘alaba · {g} o‘yin', { w: stats.battle.wins || 0, g: stats.battle.games })} />
        <Tile label={t('30 kunda topilgan coin')} value={stats.earned30} />
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="glass-card p-5">
          <p className="font-semibold mb-3">{t('Davomat (6 oy)')}</p>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={attendance}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} tickLine={false} axisLine={false} width={28} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar dataKey="present" name={t('Keldi')} stackId="a" fill="#10b981" radius={[0, 0, 4, 4]} />
                <Bar dataKey="absent" name={t('Kelmadi')} stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="glass-card p-5">
          <p className="font-semibold mb-3">{t('Coinlar (30 kun)')}</p>
          <div className="h-56">
            <ResponsiveContainer>
              <AreaChart data={coins}>
                <CartesianGrid stroke="#1f2c47" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} interval={4} />
                <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} tickLine={false} axisLine={false} width={32} />
                <Tooltip contentStyle={tooltipStyle} labelFormatter={(_, p) => p?.[0]?.payload?.day || ''} />
                <Area type="monotone" dataKey="earn" name={t('Topildi')} stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.2} />
                <Area type="monotone" dataKey="spend" name={t('Sarflandi')} stroke="#6366f1" fill="#6366f1" fillOpacity={0.15} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}

function Tile({ label, value, sub }) {
  return (
    <div className="glass-card p-4">
      <p className="text-xs text-space-400">{label}</p>
      <p className="text-2xl font-extrabold mt-1 tabular-nums">{value}</p>
      {sub && <p className="text-[11px] text-space-500 mt-0.5">{sub}</p>}
    </div>
  )
}
