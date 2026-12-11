import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Loader2, ChevronLeft, ChevronRight, CalendarDays, Clock, GraduationCap, UserCheck, UserX, Layers, AlertTriangle, CheckCircle2, Radio, Hourglass, RefreshCw, MinusCircle,
} from 'lucide-react'
import { adminService } from '../services'
import { Avatar } from '../components/ui'
import { getDirection } from '../utils/directions'
import { timeLabel, daysLabel, todayKey } from '../utils/schedule'
import { t, getLocale } from '../i18n'

const STATES = {
  marked: { label: 'Yo‘qlama qilindi', icon: CheckCircle2, cls: 'bg-green-500/15 text-green-400 border-green-500/40', dot: 'bg-green-400' },
  live: { label: 'Dars ketmoqda', icon: Radio, cls: 'bg-sky-500/15 text-sky-400 border-sky-500/40', dot: 'bg-sky-400' },
  missed: { label: 'Yo‘qlama qilinmadi', icon: AlertTriangle, cls: 'bg-red-500/15 text-red-400 border-red-500/40', dot: 'bg-red-400' },
  upcoming: { label: 'Dars hali boshlanmagan', icon: Hourglass, cls: 'bg-space-700 text-space-300 border-space-600', dot: 'bg-space-500' },
  off: { label: 'Bu kunda darsi yo‘q', icon: CalendarDays, cls: 'bg-space-800 text-space-500 border-space-700', dot: 'bg-space-700' },
}

const NO_TEACHER = 'none'

const shiftDay = (key, delta) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10)
}

const dateLabel = (key) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Intl.DateTimeFormat(getLocale(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)))
}

const timeOf = (iso) =>
  iso ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' }).format(new Date(iso)) : ''

// Guruhlarni ustoz bo'yicha ajratamiz: [{ id, teacher, groups }]
const byTeacher = (groups) => {
  const map = new Map()
  for (const g of groups) {
    const id = g.teacher?._id || NO_TEACHER
    if (!map.has(id)) map.set(id, { id, teacher: g.teacher, groups: [] })
    map.get(id).groups.push(g)
  }
  for (const v of map.values()) v.groups.sort((a, b) => (a.state === 'off') - (b.state === 'off') || a.schedule.startTime.localeCompare(b.schedule.startTime))
  return [...map.values()].sort((a, b) => (a.teacher?.name || 'я').localeCompare(b.teacher?.name || 'я'))
}

export default function AdminAttendance() {
  const [date, setDate] = useState(todayKey())
  const [data, setData] = useState(null)
  const [teacherId, setTeacherId] = useState(null)
  const [groupId, setGroupId] = useState(null)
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

  const teachers = useMemo(() => byTeacher(data?.groups || []), [data])
  const current = teachers.find((x) => x.id === teacherId) || teachers[0]
  const group = current?.groups.find((g) => g._id === groupId) || current?.groups[0]

  const isToday = date === (data?.today || todayKey())

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('Davomat')}</h1>
          <p className="text-space-400 text-sm">{t('Ustozni, so‘ng guruhni tanlang — yo‘qlama alohida ko‘rinadi')}</p>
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

      {!data ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-mars-500" size={30} /></div>
      ) : teachers.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <CalendarDays className="mx-auto text-space-600" size={44} />
          <p className="text-space-400 mt-3">{t('Bu kunda dars yo‘q')}</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[280px_1fr] gap-6">
          {/* 1-qadam: ustozlar */}
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wide text-space-500 px-1">{t('Ustozlar')}</p>
            <div className="flex lg:flex-col gap-2 overflow-x-auto pb-1">
              {teachers.map((tc) => {
                const done = tc.groups.filter((g) => g.state === 'marked').length
                const lessons = tc.groups.filter((g) => g.state !== 'off').length
                const missed = tc.groups.some((g) => g.state === 'missed')
                const active = tc.id === current.id
                return (
                  <button
                    key={tc.id}
                    onClick={() => { setTeacherId(tc.id); setGroupId(null) }}
                    className={`shrink-0 flex items-center gap-3 p-3 rounded-xl text-left transition-colors border ${
                      active ? 'bg-mars-600/15 border-mars-600/50' : 'bg-space-800 border-transparent hover:bg-space-700'
                    }`}
                  >
                    {tc.teacher ? (
                      <Avatar src={tc.teacher.avatar} name={tc.teacher.name} size="w-9 h-9" online={false} />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-space-700 flex items-center justify-center text-amber-300"><GraduationCap size={18} /></div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold truncate">{tc.teacher?.name || t('Ustoz biriktirilmagan')}</p>
                      <p className="text-xs text-space-400">{t('{n} ta guruh', { n: tc.groups.length })} · {lessons ? t('bugun {done} / {n} yo‘qlama', { done, n: lessons }) : t('bu kunda dars yo‘q')}</p>
                    </div>
                    {missed && <AlertTriangle size={16} className="text-red-400 shrink-0" />}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-4 min-w-0">
            {/* 2-qadam: shu ustozning guruhlari (3-4 ta bo'lishi mumkin) — har biri alohida */}
            <div>
              <p className="text-xs uppercase tracking-wide text-space-500 px-1 mb-2">
                {t('{name} guruhlari', { name: current.teacher?.name || t('Ustoz biriktirilmagan') })} · {current.groups.length}
              </p>
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-2">
                {current.groups.map((g, i) => {
                  const active = g._id === group._id
                  const st = STATES[g.state]
                  return (
                    <button
                      key={g._id}
                      onClick={() => setGroupId(g._id)}
                      className={`p-3 rounded-xl text-left border transition-colors ${active ? 'bg-mars-600/15 border-mars-600/60' : 'bg-space-800 border-transparent hover:bg-space-700'} ${g.state === 'off' ? 'opacity-60' : ''}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-space-700 text-space-300">{i + 1}-{t('guruh')}</span>
                        <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                        <span className="text-[11px] text-space-400 truncate">{t(st.label)}</span>
                      </div>
                      <p className="font-semibold mt-1.5 truncate">{g.name}</p>
                      <p className="text-xs text-space-400 truncate">{daysLabel(g.schedule.days)} · {timeLabel(g.schedule)}</p>
                      {g.state === 'marked' && <p className="text-xs mt-1"><span className="text-green-400">{g.present}</span><span className="text-space-500"> / </span><span className="text-red-400">{g.absent}</span><span className="text-space-500"> · {g.total}</span></p>}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 3-qadam: tanlangan guruh davomati */}
            <AnimatePresence mode="wait">
              <GroupPanel key={group._id + date} group={group} index={current.groups.indexOf(group) + 1} count={current.groups.length} />
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  )
}

function GroupPanel({ group: g, index, count }) {
  const dir = getDirection(g.direction)
  const st = STATES[g.state]
  const rate = g.present + g.absent ? Math.round((g.present / (g.present + g.absent)) * 100) : 0
  const stats = [
    { label: 'O‘quvchilar', value: g.total, icon: Layers, color: 'text-mars-400' },
    { label: 'Keldi', value: g.present, sub: g.state === 'marked' ? `${rate}%` : null, icon: UserCheck, color: 'text-green-400' },
    { label: 'Kelmadi', value: g.absent, icon: UserX, color: 'text-red-400' },
    { label: 'Belgilanmagan', value: g.state === 'marked' ? g.unmarked : '—', icon: MinusCircle, color: 'text-space-400' },
  ]

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="glass-card p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${dir.color} flex items-center justify-center font-bold shrink-0`}>{dir.short}</div>
          <div className="min-w-0">
            <p className="text-xs text-space-400 flex items-center gap-1.5">
              <GraduationCap size={13} /> {g.teacher?.name || t('Ustoz biriktirilmagan')} · {t('{i}/{n} guruh', { i: index, n: count })}
            </p>
            <p className="text-lg font-bold truncate">{g.name}</p>
            <p className="text-sm text-space-400 flex items-center gap-1.5"><Clock size={14} /> {daysLabel(g.schedule.days)} · {timeLabel(g.schedule)}{g.room ? ` · ${g.room}` : ''} · {t(dir.label)}</p>
          </div>
        </div>
        <span className={`self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${st.cls}`}>
          <st.icon size={14} /> {t(st.label)}
          {g.state === 'marked' && g.markedAt && <span className="opacity-80">· {timeOf(g.markedAt)}</span>}
        </span>
      </div>

      {g.markedBy && g.markedBy._id !== g.teacher?._id && (
        <p className="text-xs text-space-500">{t('Belgilagan: {name}', { name: g.markedBy.name })}</p>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-space-800/70 p-4">
            <div className="flex items-center justify-between">
              <p className="text-space-400 text-xs">{t(s.label)}</p>
              <s.icon size={16} className={s.color} />
            </div>
            <p className="text-xl font-bold mt-1">{s.value}{s.sub && <span className="text-xs text-space-400 font-medium ml-2">{s.sub}</span>}</p>
          </div>
        ))}
      </div>

      {g.state === 'marked' && g.total > 0 && (
        <div className="h-2 rounded-full bg-space-700 overflow-hidden flex">
          <div className="bg-green-500" style={{ width: `${(g.present / g.total) * 100}%` }} />
          <div className="bg-red-500" style={{ width: `${(g.absent / g.total) * 100}%` }} />
        </div>
      )}

      {g.state === 'off' && (
        <p className="text-sm text-space-400 rounded-xl bg-space-800/60 p-3">{t('Bu guruhning tanlangan kunda darsi yo‘q. Dars kunlari: {days}', { days: daysLabel(g.schedule.days) })}</p>
      )}

      {g.students.length === 0 ? (
        <p className="text-sm text-space-400 text-center py-6">{t('Guruhda o‘quvchi yo‘q')}</p>
      ) : (
        <div className="divide-y divide-space-700/60 rounded-xl bg-space-800/40">
          {g.students.map((s, i) => (
            <motion.div key={s._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 15) * 0.02 }} className="flex items-center gap-3 px-4 py-2.5">
              <span className="text-xs text-space-500 w-5">{i + 1}</span>
              <Avatar src={s.avatar} name={s.name} size="w-8 h-8" online={false} />
              <p className="flex-1 truncate text-sm">{s.name}</p>
              {s.status === 'present' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-500/15 text-green-400"><UserCheck size={13} /> {t('Keldi')}</span>
              ) : s.status === 'absent' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-500/15 text-red-400"><UserX size={13} /> {t('Kelmadi')}</span>
              ) : (
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-space-700 text-space-400">{t('Belgilanmagan')}</span>
              )}
            </motion.div>
          ))}
        </div>
      )}

      <Link to={`/admin/groups/${g._id}/attendance`} className="block px-3 py-2.5 rounded-xl bg-space-700/60 hover:bg-space-700 text-sm font-medium text-center">
        {t('Oylik jurnalni ochish')}
      </Link>
    </motion.div>
  )
}
