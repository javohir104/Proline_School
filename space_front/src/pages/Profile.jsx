import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Save, Loader2, Trophy, Swords, Zap, Coins } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { userService } from '../services'
import { useAuth } from '../context/AuthContext'
import { DIRECTIONS, getDirection } from '../utils/directions'
import { MarsCard, Avatar } from '../components/ui'
import { t, errorText } from '../i18n'

export default function Profile() {
  const { user, refreshUser } = useAuth()
  const [name, setName] = useState(user?.name || '')
  const [direction, setDirection] = useState(user?.direction || 'math')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setName(user?.name || '')
    setDirection(user?.direction || 'math')
  }, [user?.name, user?.direction])

  const dirty = name.trim() !== (user?.name || '') || direction !== user?.direction

  const save = async (e) => {
    e.preventDefault()
    if (name.trim().length < 2) {
      toast.error(t('Ism kamida 2 ta harf bo‘lsin'))
      return
    }
    setSaving(true)
    try {
      await userService.updateProfile({ name: name.trim(), direction })
      await refreshUser()
      toast.success(t('Profil saqlandi'))
    } catch (err) {
      toast.error(errorText(err, 'Saqlashda xatolik'))
    } finally {
      setSaving(false)
    }
  }

  const stats = user?.battleStats || {}
  const dir = getDirection(user?.direction)

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-4xl">
      <MarsCard className="flex flex-col sm:flex-row items-center gap-6">
        <Avatar name={user?.name} src={user?.avatar} user={user} size="w-24 h-24" online={false} />
        <div className="text-center sm:text-left flex-1">
          <h1 className="text-2xl font-bold">{user?.name}</h1>
          <p className="text-space-400 text-sm">{user?.email}</p>
          <span className={`inline-block mt-3 text-xs font-semibold px-3 py-1 rounded-full border ${dir.ring} ${dir.bg} ${dir.text}`}>
            {t(dir.label)}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-center">
          <Mini icon={Zap} label="XP" value={user?.xp ?? 0} cls="text-sky-400" />
          <Mini icon={Coins} label={t('Coin')} value={user?.coinBalance ?? 0} cls="text-amber-400" />
          <Mini icon={Trophy} label={t('G‘alaba')} value={stats.wins ?? 0} cls="text-emerald-400" />
          <Mini icon={Swords} label={t('Mag‘lubiyat')} value={stats.losses ?? 0} cls="text-red-400" />
        </div>
      </MarsCard>

      <MarsCard>
        <form onSubmit={save} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-space-300">{t('Ism familiya')}</label>
            <input className="input-field" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-space-300">{t('Fanim (battle yo‘nalishi)')}</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {DIRECTIONS.map((d) => {
                const active = direction === d.id
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDirection(d.id)}
                    className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-colors ${
                      active ? `${d.ring} ${d.bg}` : 'border-space-600 bg-space-700/40 hover:border-space-500'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${d.color} flex items-center justify-center text-xs font-extrabold text-white shrink-0`}>
                      {d.short}
                    </div>
                    <div>
                      <p className={`font-semibold ${active ? d.text : 'text-white'}`}>{t(d.label)}</p>
                      <p className="text-xs text-space-400">{t(d.description)}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <button type="submit" disabled={!dirty || saving} className="mars-btn gap-2">
            {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            {t('Saqlash')}
          </button>
        </form>
      </MarsCard>
    </motion.div>
  )
}

function Mini({ icon: Icon, label, value, cls }) {
  return (
    <div className="px-4 py-2 rounded-xl bg-space-800/60 border border-space-700/50 min-w-[96px]">
      <Icon size={16} className={`mx-auto ${cls}`} />
      <p className="font-bold mt-1 tabular-nums">{value}</p>
      <p className="text-[11px] text-space-400">{label}</p>
    </div>
  )
}
