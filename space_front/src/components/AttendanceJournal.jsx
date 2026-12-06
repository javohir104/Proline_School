import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, X, ChevronLeft, ChevronRight, Loader2, Clock, CalendarDays, Users, CheckCheck, Lock } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { Avatar } from './ui'
import { getDirection } from '../utils/directions'
import {
  lessonDatesInMonth,
  toMonthKey,
  todayKey,
  lessonState,
  shiftMonth,
  monthLabel,
  dateParts,
  daysLabel,
  timeLabel,
} from '../utils/schedule'
import { t, errorText } from '../i18n'

// Belgining keyingi holati: bo'sh -> keldi -> kelmadi -> bo'sh
const NEXT = { undefined: 'present', present: 'absent', absent: null }

// Guruh davomat jurnali (marsit uslubida): qatorlar — o'quvchilar, ustunlar — dars kunlari.
// load(month) -> { group, students, records: [{ student, date, status }] }
// mark(data)  -> data: { date, records: [{ student, status }] }; mark berilmasa faqat ko'rish rejimi
export default function AttendanceJournal({ groupId, load, mark }) {
  const [month, setMonth] = useState(toMonthKey(new Date()))
  const [data, setData] = useState(null)
  const [marks, setMarks] = useState({}) // { [studentId]: { [date]: status } }
  const [selected, setSelected] = useState(null)
  const [saving, setSaving] = useState(false)
  const today = todayKey()
  const readOnly = !mark
  // Har 20 soniyada dars holatini yangilaymiz (davomat faqat dars vaqtida ochiq)
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 20000)
    return () => clearInterval(id)
  }, [])
  const lesson = lessonState(data?.group?.schedule)

  const fetchData = useCallback(async () => {
    setData(null)
    try {
      const res = await load(month)
      const map = {}
      for (const r of res.data.records || []) {
        const sid = r.student?._id || r.student
        map[sid] = { ...(map[sid] || {}), [r.date]: r.status }
      }
      setMarks(map)
      setData(res.data)
    } catch (err) {
      toast.error(errorText(err, 'Davomatni yuklab bo‘lmadi'))
      setData({ students: [], group: null })
    }
  }, [load, month])

  useEffect(() => {
    fetchData()
  }, [fetchData, groupId])

  const dates = useMemo(() => lessonDatesInMonth(data?.group?.schedule, month), [data, month])

  // Oy almashganda: bugun dars bo'lsa — bugunni, aks holda oxirgi o'tgan darsni tanlaymiz
  useEffect(() => {
    if (!dates.length) return setSelected(null)
    if (dates.includes(today)) return setSelected(today)
    const past = dates.filter((d) => d <= today)
    setSelected(past.length ? past[past.length - 1] : dates[0])
  }, [dates, today])

  const canEdit = (date) => !readOnly && date === lesson.date && lesson.state === 'open'

  const save = async (date, records) => {
    const prev = marks
    // Darhol ekranda ko'rsatamiz, xato bo'lsa qaytaramiz
    setMarks((m) => {
      const next = { ...m }
      for (const r of records) next[r.student] = { ...(next[r.student] || {}), [date]: r.status || undefined }
      return next
    })
    setSaving(true)
    try {
      const res = await mark({ date, records })
      // Darsga kelgani uchun avtomatik coin (oddiy 1, Premium 2)
      const coins = res?.data?.coins || []
      if (coins.length) {
        const total = coins.reduce((sum, c) => sum + c.amount, 0)
        toast.success(t('{n} o‘quvchiga darsga kelgani uchun +{total} coin berildi', { n: coins.length, total }))
      }
    } catch (err) {
      setMarks(prev)
      toast.error(errorText(err, 'Saqlab bo‘lmadi'))
    } finally {
      setSaving(false)
    }
  }

  const setStatus = (studentId, date, status) => {
    if (!canEdit(date)) return
    save(date, [{ student: studentId, status }])
  }

  const cycle = (studentId, date) => setStatus(studentId, date, NEXT[marks[studentId]?.[date]])

  const markAllPresent = (date) => {
    const rest = data.students.filter((s) => !marks[s._id]?.[date])
    if (!rest.length) return toast(t('Hammaga belgi qo‘yilgan'))
    save(date, rest.map((s) => ({ student: s._id, status: 'present' })))
  }

  const stats = (studentId) => {
    const m = marks[studentId] || {}
    const present = dates.filter((d) => m[d] === 'present').length
    const absent = dates.filter((d) => m[d] === 'absent').length
    return { present, absent }
  }

  if (!data) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-mars-500" size={30} />
      </div>
    )
  }

  const { group, students } = data
  const dir = group ? getDirection(group.direction) : null
  const selectedCount = selected
    ? {
        present: students.filter((s) => marks[s._id]?.[selected] === 'present').length,
        absent: students.filter((s) => marks[s._id]?.[selected] === 'absent').length,
      }
    : null

  return (
    <div className="space-y-6">
      {group && (
        <div className="glass-card p-5 flex flex-col md:flex-row md:items-center gap-4 justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${dir.color} flex items-center justify-center font-bold`}>{dir.short}</div>
            <div>
              <h2 className="text-xl font-bold">{group.name}</h2>
              <p className="text-sm text-space-400 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>{t(dir.label)}</span>
                <span className="flex items-center gap-1"><CalendarDays size={14} /> {daysLabel(group.schedule?.days)}</span>
                <span className="flex items-center gap-1"><Clock size={14} /> {timeLabel(group.schedule)}</span>
                <span className="flex items-center gap-1"><Users size={14} /> {t('{n} ta o‘quvchi', { n: students.length })}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start md:self-auto">
            <button onClick={() => setMonth(shiftMonth(month, -1))} className="p-2 rounded-lg bg-space-800 hover:bg-space-700"><ChevronLeft size={18} /></button>
            <span className="min-w-[130px] text-center font-semibold">{monthLabel(month)}</span>
            <button onClick={() => setMonth(shiftMonth(month, 1))} className="p-2 rounded-lg bg-space-800 hover:bg-space-700"><ChevronRight size={18} /></button>
          </div>
        </div>
      )}

      {students.length === 0 ? (
        <div className="glass-card p-12 text-center text-space-400">{t('Guruhda hali o‘quvchi yo‘q')}</div>
      ) : dates.length === 0 ? (
        <div className="glass-card p-12 text-center text-space-400">{t('Bu oyda dars kunlari yo‘q (jadval belgilanmagan)')}</div>
      ) : (
        <>
          {/* Tanlangan dars kuni: katta tugmalar (telefonda qulay) */}
          {selected && (
            <div className="glass-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-space-500">
                    {selected === today ? t('Bugungi dars') : t('Dars kuni')}
                  </p>
                  <p className="text-lg font-bold">
                    {dateParts(selected).day} {monthLabel(month).split(' ')[0]}, {dateParts(selected).week}
                    {saving && <Loader2 size={16} className="inline ml-2 animate-spin text-space-400" />}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 font-semibold">✓ {selectedCount.present}</span>
                  <span className="px-3 py-1.5 rounded-lg bg-red-500/15 text-red-300 font-semibold">✗ {selectedCount.absent}</span>
                  {canEdit(selected) && (
                    <button onClick={() => markAllPresent(selected)} className="px-3 py-1.5 rounded-lg bg-space-700 hover:bg-space-600 flex items-center gap-1.5">
                      <CheckCheck size={16} /> {t('Qolganlar keldi')}
                    </button>
                  )}
                </div>
              </div>
              {!canEdit(selected) && !readOnly && (
                <div className="flex items-center gap-2 text-sm text-amber-300/90 mb-3 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <Lock size={15} />
                  {selected !== lesson.date
                    ? t('Davomat faqat dars kuni, dars vaqtida ({time}) qilinadi', { time: timeLabel(data.group.schedule) })
                    : lesson.state === 'before'
                      ? t('Davomat dars boshlanganda ochiladi ({time})', { time: data.group.schedule.startTime })
                      : t('Dars tugadi — davomat yopildi')}
                </div>
              )}
              {canEdit(selected) && (
                <p className="flex items-center gap-2 text-sm text-emerald-300 mb-3">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  {t('Dars ketyapti — davomat {time} gacha ochiq', { time: data.group.schedule.endTime })}
                </p>
              )}
              <div className="grid sm:grid-cols-2 gap-2">
                {students.map((s) => {
                  const st = marks[s._id]?.[selected]
                  return (
                    <div
                      key={s._id}
                      className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${
                        st === 'present'
                          ? 'border-emerald-500/40 bg-emerald-500/5'
                          : st === 'absent'
                            ? 'border-red-500/40 bg-red-500/5'
                            : 'border-space-700 bg-space-800/40'
                      }`}
                    >
                      <Avatar name={s.name} src={s.avatar} user={s} size="w-9 h-9" online={false} />
                      <span className="flex-1 min-w-0 truncate font-medium">{s.name}</span>
                      <StatusButton
                        active={st === 'present'}
                        disabled={!canEdit(selected)}
                        onClick={() => setStatus(s._id, selected, st === 'present' ? null : 'present')}
                        kind="present"
                      />
                      <StatusButton
                        active={st === 'absent'}
                        disabled={!canEdit(selected)}
                        onClick={() => setStatus(s._id, selected, st === 'absent' ? null : 'absent')}
                        kind="absent"
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Oylik jurnal */}
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-space-700">
                    <th className="sticky left-0 z-10 bg-space-800 text-left px-4 py-3 font-semibold min-w-[180px]">{t('O‘quvchi')}</th>
                    {dates.map((d) => {
                      const p = dateParts(d)
                      const isSel = d === selected
                      return (
                        <th key={d} className="px-1 py-2 font-normal">
                          <button
                            onClick={() => setSelected(d)}
                            className={`w-10 rounded-lg py-1 flex flex-col items-center transition-colors ${
                              isSel ? 'bg-mars-600 text-white' : d === today ? 'bg-space-700 text-white' : 'text-space-400 hover:bg-space-700/60'
                            }`}
                          >
                            <span className="text-[10px] uppercase">{p.week}</span>
                            <span className="font-bold">{p.day}</span>
                          </button>
                        </th>
                      )
                    })}
                    <th className="px-3 py-3 text-center font-semibold text-emerald-400">✓</th>
                    <th className="px-3 py-3 text-center font-semibold text-red-400">✗</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => {
                    const st = stats(s._id)
                    return (
                      <tr key={s._id} className="border-b border-space-700/50 hover:bg-white/[0.02]">
                        <td className="sticky left-0 z-10 bg-space-800 px-4 py-2">
                          <div className="flex items-center gap-2">
                            <Avatar name={s.name} src={s.avatar} user={s} size="w-7 h-7" online={false} />
                            <span className="truncate max-w-[140px]">{s.name}</span>
                          </div>
                        </td>
                        {dates.map((d) => {
                          const v = marks[s._id]?.[d]
                          return (
                            <td key={d} className={`px-1 py-1.5 text-center ${d === selected ? 'bg-mars-600/5' : ''}`}>
                              <button
                                onClick={() => cycle(s._id, d)}
                                disabled={!canEdit(d)}
                                className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-all ${
                                  v === 'present'
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : v === 'absent'
                                      ? 'bg-red-500/20 text-red-400'
                                      : canEdit(d)
                                        ? 'bg-space-700/40 hover:bg-space-600'
                                        : 'bg-space-800/40 opacity-40'
                                } ${canEdit(d) ? 'active:scale-90' : 'cursor-default'}`}
                              >
                                {v === 'present' && <Check size={16} strokeWidth={3} />}
                                {v === 'absent' && <X size={16} strokeWidth={3} />}
                              </button>
                            </td>
                          )
                        })}
                        <td className="px-3 text-center font-semibold text-emerald-400">{st.present}</td>
                        <td className="px-3 text-center font-semibold text-red-400">{st.absent}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {!readOnly && (
              <p className="px-4 py-3 text-xs text-space-500 border-t border-space-700/60">
                {t('Katakni bosing: bo‘sh → ✓ keldi → ✗ kelmadi → bo‘sh. Kelajakdagi kunlar yopiq.')}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function StatusButton({ kind, active, disabled, onClick }) {
  const present = kind === 'present'
  return (
    <motion.button
      whileTap={disabled ? undefined : { scale: 0.88 }}
      onClick={onClick}
      disabled={disabled}
      title={present ? t('Keldi') : t('Kelmadi')}
      className={`w-10 h-10 rounded-xl flex items-center justify-center border-2 transition-colors disabled:opacity-40 ${
        active
          ? present
            ? 'bg-emerald-500 border-emerald-500 text-white'
            : 'bg-red-500 border-red-500 text-white'
          : present
            ? 'border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10'
            : 'border-red-500/40 text-red-400 hover:bg-red-500/10'
      }`}
    >
      {present ? <Check size={20} strokeWidth={3} /> : <X size={20} strokeWidth={3} />}
    </motion.button>
  )
}
