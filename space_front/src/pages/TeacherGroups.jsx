import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, Users, Clock, CalendarDays, ChevronRight, BookOpen, Coins } from 'lucide-react'
import { teacherService } from '../services'
import { getDirection } from '../utils/directions'
import { daysLabel, timeLabel, isLessonDay } from '../utils/schedule'
import { t } from '../i18n'

export default function TeacherGroups() {
  const [groups, setGroups] = useState(null)

  useEffect(() => {
    teacherService
      .getGroups()
      .then((res) => setGroups(res.data.groups || []))
      .catch(() => setGroups([]))
  }, [])

  if (!groups) {
    return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-mars-500" size={30} /></div>
  }

  // Bugun darsi bor guruhlar birinchi
  const sorted = [...groups].sort((a, b) => Number(isLessonDay(b.schedule)) - Number(isLessonDay(a.schedule)))
  const todayCount = groups.filter((g) => isLessonDay(g.schedule)).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('Guruhlarim')}</h1>
        <p className="text-space-400 text-sm">
          {todayCount ? t('Bugun {n} ta guruhda dars bor — guruhni ochib davomat qiling', { n: todayCount }) : t('Bugun dars yo‘q')}
        </p>
      </div>

      {groups.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <BookOpen className="mx-auto text-space-600" size={44} />
          <p className="text-space-400 mt-3">{t('Sizga hali guruh biriktirilmagan. Admin guruh ochib sizni ustoz qilib belgilaydi.')}</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {sorted.map((g) => {
            const dir = getDirection(g.direction)
            const today = isLessonDay(g.schedule)
            return (
              <motion.div key={g._id} whileHover={{ y: -3 }}>
                <Link to={`/teacher/groups/${g._id}`} className="glass-card p-5 block relative overflow-hidden">
                  {today && (
                    <span className="absolute top-4 right-4 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      {t('Bugun dars')}
                    </span>
                  )}
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${dir.color} flex items-center justify-center font-bold`}>{dir.short}</div>
                  <p className="font-bold text-lg mt-3">{g.name}</p>
                  <p className="text-sm text-space-400">{t(dir.label)}</p>
                  <div className="mt-4 space-y-1.5 text-sm text-space-300">
                    <p className="flex items-center gap-2"><CalendarDays size={15} className="text-space-500" /> {daysLabel(g.schedule?.days)}</p>
                    <p className="flex items-center gap-2"><Clock size={15} className="text-space-500" /> {timeLabel(g.schedule)}{g.room ? ` · ${g.room}` : ''}</p>
                    <p className="flex items-center gap-2"><Users size={15} className="text-space-500" /> {t('{n} ta o‘quvchi', { n: g.studentsCount ?? g.students?.length ?? 0 })}</p>
                    {g.coinBudget && (
                      <p className="flex items-center gap-2"><Coins size={15} className="text-amber-400" /> <span className={g.coinBudget.remaining <= g.coinBudget.total * 0.15 ? 'text-red-400' : 'text-amber-300'}>{t('{n} coin qoldi', { n: g.coinBudget.remaining })}</span><span className="text-space-500 text-xs">/ {g.coinBudget.total}</span></p>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-end text-sm font-semibold text-mars-400">
                    {t('Davomat')} <ChevronRight size={16} />
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
