import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Loader2, ChevronLeft, ChevronRight, CalendarDays, Clock, GraduationCap, UserCheck, UserX, Layers, AlertTriangle, CheckCircle2, Radio, Hourglass, RefreshCw,
} from 'lucide-react'
import { adminService } from '../services'
import { Avatar } from '../components/ui'
import { getDirection } from '../utils/directions'
import { timeLabel, todayKey } from '../utils/schedule'
import { t, getLocale } from '../i18n'

const STATES = {
  marked: { label: 'Yo‘qlama qilindi', icon: CheckCircle2, cls: 'bg-green-500/15 text-green-400 border-green-500/40' },
  live: { label: 'Dars ketmoqda', icon: Radio, cls: 'bg-sky-500/15 text-sky-400 border-sky-500/40' },
  missed: { label: 'Yo‘qlama qilinmadi', icon: AlertTriangle, cls: 'bg-red-500/15 text-red-400 border-red-500/40' },
  upcoming: { label: 'Dars hali boshlanmagan', icon: Hourglass, cls: 'bg-space-700 text-space-300 border-space-600' },
}

const FILTERS = [
  { id: '', label: 'Hammasi' },
  { id: 'marked', label: 'Qilingan' },
  { id: 'live', label: 'Hozir' },
  { id: 'missed', label: 'Qilinmagan' },
  { id: 'upcoming', label: 'Kutilmoqda' },
]

const shiftDay = (key, delta) => {
  const [y, m, d] = key.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + delta))
  return dt.toISOString().slice(0, 10)
}

const dateLabel = (key) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Intl.DateTimeFormat(getLocale(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)))
}

const timeOf = (iso) =>
  iso ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' }).format(new Date(iso)) : ''

export default function AdminAttendance() {
  const [date, setDate] = useState(todayKey())
  const [data, setData] = useState(null)
  const [filter, setFilter] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(
    (silent) => {
      if (!silent) setData(null)
      setRefreshing(true)
      return adminService
        .getAttendanceOverview(date)
        .then((res) => setData(res.data))
        .catch(() => setData((d) => d || { groups: [], summary: {} }))
        .finally(() => setRefreshing(false))
    },
    [date],
  )

  useEffect(() => {
    load()
    // Ustoz yo'qlama qilganda admin darhol ko'rishi uchun har 15 soniyada yangilanadi
    const timer = setInterval(() => load(true), 15000)
    return () => clearInterval(timer)
  }, [load])

  const isToday = date === (data?.today || todayKey())
  const s = data?.summary || {}
  const rate = s.present + s.absent ? Math.round((s.present / (s.present + s.absent)) * 100) : 0
  const groups = (data?.groups || []).filter((g) => !filter || g.state === filter)

  const stats = [
    { label: 'Bugungi darslar', value: s.groups ?? 0, icon: Layers, color: 'text-mars-400' },
    { label: 'Yo‘qlama qilindi', value: `${s.marked ?? 0} / ${s.groups ?? 0}`, icon: CheckCircle2, color: 'text-green-400' },
    { label: 'Kelganlar', value: s.present ?? 0, sub: `${rate}%`, icon: UserCheck, color: 'text-green-400' },
    { label: 'Kelmaganlar', value: s.absent ?? 0, icon: UserX, color: 'text-red-400' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('Davomat')}</h1>
          <p className="text-space-400 text-sm">{t('Ustozlar qilgan yo‘qlama — barcha guruhlar bo‘yicha')}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setDate((d) => shiftDay(d, -1))} className="p-2.5 rounded-xl bg-space-800 hover:bg-space-700"><ChevronLeft size={18} /></button>
          <label className="relative flex items-center gap-2 px-4 py-2.5 rounded-xl bg-space-800 text-sm font-medium cursor-pointer">
            <CalendarDays size={16} className="text-mars-400" />
            <span className="capitalize">{dateLabel(date)}</span>
            <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
          </label>
          <button onClick={() => setDate((d) => shiftDay(d, 1))} className="p-2.5 rounded-xl bg-space-800 hover:bg-space-700"><ChevronRight size={18} /></button>
          {!isToday && (
            <button onClick={() => setDate(data?.today || todayKey())} className="px-3 py-2.5 rounded-xl bg-mars-600 text-white text-sm font-medium">{t('Bugun')}</button>
          )}
          <button onClick={() => load(true)} className="p-2.5 rounded-xl bg-space-800 hover:bg-space-700" title={t('Yangilash')}>
            <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((st, i) => (
          <motion.div key={st.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-space-400 text-sm">{t(st.label)}</p>
                <p className="text-2xl font-bold mt-1">{st.value}{st.sub && <span className="text-sm text-space-400 font-medium ml-2">{st.sub}</span>}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl bg-space-700 flex items-center justify-center ${st.color}`}><st.icon size={20} /></div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const count = f.id ? s[f.id] ?? 0 : s.groups ?? 0
          return (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${filter === f.id ? 'bg-mars-600 text-white' : 'bg-space-800 text-space-400 hover:text-white'}`}
            >
              {t(f.label)} <span className="opacity-70">({count})</span>
            </button>
          )
        })}
      </div>

      {!data ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-mars-500" size={30} /></div>
      ) : groups.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <CalendarDays className="mx-auto text-space-600" size={44} />
          <p className="text-space-400 mt-3">{t('Bu kunda dars yo‘q')}</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {groups.map((g, i) => {
            const dir = getDirection(g.direction)
            const st = STATES[g.state]
            const pct = g.total ? Math.round((g.present / g.total) * 100) : 0
            return (
              <motion.div key={g._id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.04 }} whileHover={{ y: -3 }} className="glass-card p-5 flex flex-col">
                <div className="flex items-start gap-3">
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${dir.color} flex items-center justify-center font-bold shrink-0`}>{dir.short}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold truncate">{g.name}</p>
                    <p className="text-xs text-space-400 flex items-center gap-1"><Clock size={12} /> {timeLabel(g.schedule)}{g.room ? ` · ${g.room}` : ''}</p>
                  </div>
                </div>

                <span className={`mt-3 self-start inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${st.cls}`}>
                  <st.icon size={13} /> {t(st.label)}
                  {g.state === 'marked' && g.markedAt && <span className="opacity-80">· {timeOf(g.markedAt)}</span>}
                </span>

                <div className="mt-3 space-y-1.5 text-sm text-space-300 flex-1">
                  <p className="flex items-center gap-2"><GraduationCap size={15} className="text-space-500" /> {g.teacher?.name || <span className="text-amber-300">{t('Ustoz biriktirilmagan')}</span>}</p>
                  {g.markedBy && g.markedBy._id !== g.teacher?._id && (
                    <p className="text-xs text-space-500">{t('Belgilagan: {name}', { name: g.markedBy.name })}</p>
                  )}
                </div>

                {g.state === 'marked' && (
                  <div className="mt-3">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-green-400">{t('Keldi')}: {g.present}</span>
                      <span className="text-red-400">{t('Kelmadi')}: {g.absent}</span>
                      {g.unmarked > 0 && <span className="text-space-400">{t('Belgilanmagan')}: {g.unmarked}</span>}
                    </div>
                    <div className="h-2 rounded-full bg-space-700 overflow-hidden flex">
                      <div className="bg-green-500" style={{ width: `${pct}%` }} />
                      <div className="bg-red-500" style={{ width: `${g.total ? (g.absent / g.total) * 100 : 0}%` }} />
                    </div>
                    {g.absentStudents.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {g.absentStudents.map((a) => (
                          <span key={a._id} className="inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full bg-red-500/10 text-red-300 text-xs">
                            <Avatar src={a.avatar} name={a.name} size="w-5 h-5" online={false} /> {a.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {g.state !== 'marked' && <p className="mt-3 text-xs text-space-500">{t('{n} o‘quvchi', { n: g.total })}</p>}

                <Link to={`/admin/groups/${g._id}/attendance`} className="mt-4 px-3 py-2.5 rounded-xl bg-space-700/60 hover:bg-space-700 text-sm font-medium text-center">
                  {t('Jurnalni ochish')}
                </Link>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
