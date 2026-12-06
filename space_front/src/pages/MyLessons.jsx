import { useEffect, useMemo, useState } from 'react'
import { Loader2, Clock, CalendarDays, GraduationCap, ChevronLeft, ChevronRight, Check, X, BookOpen } from 'lucide-react'
import { studentService } from '../services'
import { getDirection } from '../utils/directions'
import {
  daysLabel, timeLabel, isLessonDay, lessonDatesInMonth, toMonthKey, shiftMonth, monthLabel, dateParts, todayKey,
} from '../utils/schedule'
import { t } from '../i18n'

export default function MyLessons() {
  const [groups, setGroups] = useState(null)

  useEffect(() => {
    studentService
      .getMyGroups()
      .then((res) => setGroups(res.data.groups || []))
      .catch(() => setGroups([]))
  }, [])

  if (!groups) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-mars-500" size={30} /></div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('Darslarim')}</h1>
        <p className="text-space-400 text-sm">{t('Dars jadvali va davomatingiz')}</p>
      </div>
      {groups.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <BookOpen className="mx-auto text-space-600" size={44} />
          <p className="text-space-400 mt-3">{t('Siz hali guruhga qo‘shilmagansiz. Admin sizni guruhga qo‘shadi.')}</p>
        </div>
      ) : (
        groups.map((g) => <GroupCard key={g._id} group={g} />)
      )}
    </div>
  )
}

function GroupCard({ group }) {
  const [month, setMonth] = useState(toMonthKey(new Date()))
  const [records, setRecords] = useState(null)
  const dir = getDirection(group.direction)
  const today = todayKey()

  useEffect(() => {
    setRecords(null)
    studentService
      .getMyAttendance(group._id, month)
      .then((res) => {
        const map = {}
        for (const r of res.data.records || []) map[r.date] = r.status
        setRecords(map)
      })
      .catch(() => setRecords({}))
  }, [group._id, month])

  const dates = useMemo(() => lessonDatesInMonth(group.schedule, month), [group.schedule, month])
  const present = records ? dates.filter((d) => records[d] === 'present').length : 0
  const absent = records ? dates.filter((d) => records[d] === 'absent').length : 0
  const marked = present + absent

  return (
    <div className="glass-card p-5 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center gap-4 justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${dir.color} flex items-center justify-center font-bold`}>{dir.short}</div>
          <div>
            <p className="font-bold text-lg flex items-center gap-2">
              {group.name}
              {isLessonDay(group.schedule) && <span className="px-2 py-0.5 rounded-full text-[11px] bg-emerald-500/20 text-emerald-300">{t('Bugun dars')}</span>}
            </p>
            <p className="text-sm text-space-400 flex flex-wrap gap-x-3 gap-y-1">
              <span className="flex items-center gap-1"><CalendarDays size={14} /> {daysLabel(group.schedule?.days)}</span>
              <span className="flex items-center gap-1"><Clock size={14} /> {timeLabel(group.schedule)}{group.room ? ` · ${group.room}` : ''}</span>
              {group.teacher && <span className="flex items-center gap-1"><GraduationCap size={14} /> {group.teacher.name}</span>}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setMonth(shiftMonth(month, -1))} className="p-2 rounded-lg bg-space-800 hover:bg-space-700"><ChevronLeft size={18} /></button>
          <span className="min-w-[120px] text-center font-semibold text-sm">{monthLabel(month)}</span>
          <button onClick={() => setMonth(shiftMonth(month, 1))} className="p-2 rounded-lg bg-space-800 hover:bg-space-700"><ChevronRight size={18} /></button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label={t('Keldi')} value={present} cls="text-emerald-400" />
        <Stat label={t('Kelmadi')} value={absent} cls="text-red-400" />
        <Stat label={t('Davomat')} value={marked ? `${Math.round((present / marked) * 100)}%` : '—'} cls="text-white" />
      </div>

      {!records ? (
        <div className="flex justify-center py-6"><Loader2 className="animate-spin text-mars-500" /></div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {dates.map((d) => {
            const p = dateParts(d)
            const st = records[d]
            return (
              <div
                key={d}
                className={`w-14 rounded-xl py-2 flex flex-col items-center border ${
                  st === 'present'
                    ? 'bg-emerald-500/15 border-emerald-500/40'
                    : st === 'absent'
                      ? 'bg-red-500/15 border-red-500/40'
                      : d === today
                        ? 'border-mars-500 bg-space-800'
                        : 'border-space-700 bg-space-800/40 text-space-500'
                }`}
              >
                <span className="text-[10px] uppercase">{p.week}</span>
                <span className="font-bold">{p.day}</span>
                <span className="h-4 flex items-center">
                  {st === 'present' && <Check size={14} strokeWidth={3} className="text-emerald-400" />}
                  {st === 'absent' && <X size={14} strokeWidth={3} className="text-red-400" />}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, cls }) {
  return (
    <div className="rounded-xl bg-space-800/60 p-3 text-center">
      <p className="text-xs text-space-400">{label}</p>
      <p className={`text-xl font-bold ${cls}`}>{value}</p>
    </div>
  )
}
