import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, X, Loader2, Pencil, Trash2, Users, Clock, CalendarDays, Wallet, ClipboardCheck, UserPlus, Search, GraduationCap, Layers, Coins,
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { adminService } from '../services'
import { Avatar } from '../components/ui'
import { DIRECTIONS, getDirection } from '../utils/directions'
import { WEEK_DAYS, DAY_PRESETS, daysLabel, timeLabel, formatSum } from '../utils/schedule'
import { t, errorText } from '../i18n'
import { confirmDialog } from '../components/ConfirmDialog'

export default function AdminGroups() {
  const [groups, setGroups] = useState(null)
  const [direction, setDirection] = useState('')
  const [editing, setEditing] = useState(null) // null | {} (yangi) | group
  const [members, setMembers] = useState(null) // group

  const load = useCallback(
    () =>
      adminService
        .getGroups({ direction: direction || undefined })
        .then((res) => setGroups(res.data.groups || []))
        .catch(() => setGroups([])),
    [direction],
  )

  useEffect(() => {
    load()
  }, [load])

  const remove = async (g) => {
    if (!(await confirmDialog({ title: 'Rostdan ham davom etmoqchimisiz?', message: t('"{name}" guruhi o‘chirilsinmi? Davomat tarixi ham o‘chadi.', { name: g.name }), danger: true }))) return
    try {
      await adminService.deleteGroup(g._id)
      toast.success(t('Guruh o‘chirildi'))
      load()
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('Guruhlar')}</h1>
          <p className="text-space-400 text-sm">{t('Guruh oching, ustoz va dars vaqtini belgilang, o‘quvchilarni qo‘shing')}</p>
        </div>
        <button onClick={() => setEditing({})} className="mars-btn gap-2">
          <Plus size={18} /> {t('Guruh ochish')}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[{ id: '', label: 'Hammasi' }, ...DIRECTIONS].map((d) => (
          <button
            key={d.id}
            onClick={() => setDirection(d.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              direction === d.id ? 'bg-mars-600 text-white' : 'bg-space-800 text-space-400 hover:text-white'
            }`}
          >
            {t(d.label)}
          </button>
        ))}
      </div>

      {!groups ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-mars-500" size={30} /></div>
      ) : groups.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Layers className="mx-auto text-space-600" size={44} />
          <p className="text-space-400 mt-3">{t('Hali guruh ochilmagan')}</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {groups.map((g) => {
            const dir = getDirection(g.direction)
            return (
              <motion.div key={g._id} whileHover={{ y: -3 }} className="glass-card p-5 flex flex-col">
                <div className="flex items-start gap-3">
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${dir.color} flex items-center justify-center font-bold shrink-0`}>{dir.short}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold truncate">{g.name}</p>
                    <p className="text-xs text-space-400">{t(dir.label)}</p>
                  </div>
                  <button onClick={() => setEditing(g)} className="p-2 rounded-lg text-space-500 hover:text-white hover:bg-space-700" title={t('Tahrirlash')}><Pencil size={16} /></button>
                  <button onClick={() => remove(g)} className="p-2 rounded-lg text-space-500 hover:text-red-400 hover:bg-red-500/10" title={t('O‘chirish')}><Trash2 size={16} /></button>
                </div>

                <div className="mt-4 space-y-1.5 text-sm text-space-300 flex-1">
                  <p className="flex items-center gap-2"><GraduationCap size={15} className="text-space-500" /> {g.teacher?.name || <span className="text-amber-300">{t('Ustoz biriktirilmagan')}</span>}</p>
                  <p className="flex items-center gap-2"><CalendarDays size={15} className="text-space-500" /> {daysLabel(g.schedule?.days) || '—'}</p>
                  <p className="flex items-center gap-2"><Clock size={15} className="text-space-500" /> {timeLabel(g.schedule) || '—'}{g.room ? ` · ${g.room}` : ''}</p>
                  <p className="flex items-center gap-2"><Wallet size={15} className="text-space-500" /> {formatSum(g.price)} / {t('oy')}</p>
                  {g.coinBudget && (
                    <p className="flex items-center gap-2"><Coins size={15} className="text-amber-400" /> <span className={g.coinBudget.remaining <= g.coinBudget.total * 0.15 ? 'text-red-400' : 'text-amber-300'}>{t('{n} coin qoldi', { n: g.coinBudget.remaining })}</span><span className="text-space-500 text-xs">/ {g.coinBudget.total}</span></p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 mt-4">
                  <button onClick={() => setMembers(g)} className="px-3 py-2.5 rounded-xl bg-space-700/60 hover:bg-space-700 text-sm font-medium flex items-center justify-center gap-2">
                    <Users size={16} /> {t('{n} o‘quvchi', { n: g.studentsCount ?? g.students?.length ?? 0 })}
                  </button>
                  <Link to={`/admin/groups/${g._id}/attendance`} className="px-3 py-2.5 rounded-xl bg-space-700/60 hover:bg-space-700 text-sm font-medium flex items-center justify-center gap-2">
                    <ClipboardCheck size={16} /> {t('Davomat')}
                  </Link>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      <AnimatePresence>
        {editing && <GroupModal group={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />}
        {members && <MembersModal group={members} onClose={() => { setMembers(null); load() }} />}
      </AnimatePresence>
    </div>
  )
}

function Modal({ children, onClose, wide }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ y: 20, scale: 0.97 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 20, scale: 0.97 }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} bg-space-800 border border-space-700 rounded-2xl p-6 max-h-[90vh] overflow-y-auto`}
      >
        {children}
      </motion.div>
    </motion.div>
  )
}

function GroupModal({ group, onClose, onSaved }) {
  const isNew = !group._id
  const [teachers, setTeachers] = useState([])
  const [form, setForm] = useState({
    name: group.name || '',
    direction: group.direction || 'math',
    teacher: group.teacher?._id || group.teacher || '',
    days: group.schedule?.days || [1, 3, 5],
    startTime: group.schedule?.startTime || '14:00',
    endTime: group.schedule?.endTime || '15:30',
    price: group.price ?? '',
    room: group.room || '',
    startDate: group.startDate ? group.startDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    adminService.getTeachers().then((res) => setTeachers(res.data.teachers || [])).catch(() => {})
  }, [])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  // Faqat shu fan ustozlari
  const subjectTeachers = teachers.filter((x) => x.direction === form.direction)
  const toggleDay = (id) =>
    setForm((f) => ({ ...f, days: f.days.includes(id) ? f.days.filter((d) => d !== id) : [...f.days, id].sort() }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.days.length) return toast.error(t('Kamida bitta dars kunini tanlang'))
    if (form.endTime <= form.startTime) return toast.error(t('Tugash vaqti boshlanishdan keyin bo‘lsin'))
    const payload = {
      name: form.name,
      direction: form.direction,
      teacher: form.teacher || null,
      schedule: { days: form.days, startTime: form.startTime, endTime: form.endTime },
      price: Number(form.price) || 0,
      room: form.room,
      startDate: form.startDate,
    }
    setSaving(true)
    try {
      if (isNew) await adminService.createGroup(payload)
      else await adminService.updateGroup(group._id, payload)
      toast.success(isNew ? t('Guruh ochildi') : t('Saqlandi'))
      onSaved()
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{isNew ? t('Yangi guruh') : t('Guruhni tahrirlash')}</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-space-700"><X size={20} /></button>
        </div>

        <input className="input-field" placeholder={t('Guruh nomi (masalan: Ingliz A1 — 14:00)')} value={form.name} onChange={set('name')} required />

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-xs text-space-400">{t('Fan')}</span>
            <select
              className="input-field"
              value={form.direction}
              onChange={(e) => {
                const direction = e.target.value
                // Ustoz boshqa fandan bo'lsa — tanlovni tozalaymiz
                setForm((f) => ({ ...f, direction, teacher: teachers.find((x) => x._id === f.teacher)?.direction === direction ? f.teacher : '' }))
              }}
            >
              {DIRECTIONS.map((d) => <option key={d.id} value={d.id}>{t(d.label)}</option>)}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs text-space-400">{t('Ustoz')}</span>
            <select className="input-field" value={form.teacher} onChange={set('teacher')}>
              <option value="">{t('Tanlanmagan')}</option>
              {subjectTeachers.map((tt) => <option key={tt._id} value={tt._id}>{tt.name}</option>)}
            </select>
            {teachers.length > 0 && subjectTeachers.length === 0 && (
              <span className="text-[11px] text-amber-300">{t('Bu fanga ustoz yo‘q — avval “Ustozlar” bo‘limida qo‘shing')}</span>
            )}
          </label>
        </div>

        <div className="space-y-2">
          <span className="text-xs text-space-400">{t('Dars kunlari')}</span>
          <div className="flex flex-wrap gap-2">
            {WEEK_DAYS.map((d) => (
              <button
                type="button"
                key={d.id}
                onClick={() => toggleDay(d.id)}
                title={t(d.label)}
                className={`w-11 h-11 rounded-xl text-sm font-bold transition-colors ${
                  form.days.includes(d.id) ? 'bg-mars-600 text-white' : 'bg-space-700/60 text-space-400 hover:text-white'
                }`}
              >
                {t(d.short)}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {DAY_PRESETS.map((p) => (
              <button type="button" key={t(p.label)} onClick={() => setForm((f) => ({ ...f, days: p.days }))} className="text-xs px-3 py-1.5 rounded-lg bg-space-900/60 border border-space-700 text-space-300 hover:border-mars-500">
                {t(p.label)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-xs text-space-400">{t('Boshlanish')}</span>
            <input type="time" className="input-field" value={form.startTime} onChange={set('startTime')} required />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-space-400">{t('Tugash')}</span>
            <input type="time" className="input-field" value={form.endTime} onChange={set('endTime')} required />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-space-400">{t('Oylik to‘lov (so‘m)')}</span>
            <input type="number" min="0" step="1000" className="input-field" placeholder="400000" value={form.price} onChange={set('price')} required />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-space-400">{t('Xona')}</span>
            <input className="input-field" placeholder="2-xona" value={form.room} onChange={set('room')} />
          </label>
          <label className="space-y-1 col-span-2">
            <span className="text-xs text-space-400">{t('Guruh boshlangan sana')}</span>
            <input type="date" className="input-field" value={form.startDate} onChange={set('startDate')} />
          </label>
        </div>

        <button type="submit" disabled={saving} className="mars-btn w-full gap-2">
          {saving && <Loader2 size={18} className="animate-spin" />} {isNew ? t('Guruh ochish') : t('Saqlash')}
        </button>
      </form>
    </Modal>
  )
}

function MembersModal({ group, onClose }) {
  const [current, setCurrent] = useState(null)
  const [search, setSearch] = useState('')
  const [found, setFound] = useState(null)
  const [allSubjects, setAllSubjects] = useState(false)

  const loadGroup = useCallback(
    () => adminService.getGroup(group._id).then((res) => setCurrent(res.data.group.students || [])).catch(() => setCurrent([])),
    [group._id],
  )

  useEffect(() => {
    loadGroup()
  }, [loadGroup])

  useEffect(() => {
    // Faqat bazada bor (ro'yxatdan o'tgan) o'quvchilar
    const tt = setTimeout(() => {
      adminService
        .getStudents({ search: search.trim() || undefined, role: 'user', direction: allSubjects ? undefined : group.direction })
        .then((res) => setFound(res.data.students || []))
        .catch(() => setFound([]))
    }, 250)
    return () => clearTimeout(tt)
  }, [search, allSubjects, group.direction])

  const add = async (s) => {
    try {
      await adminService.addGroupStudent(group._id, s._id)
      toast.success(t('{name} qo‘shildi', { name: s.name }))
      setSearch('')
      loadGroup()
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    }
  }

  const remove = async (s) => {
    if (!(await confirmDialog({ title: 'Rostdan ham davom etmoqchimisiz?', message: t('{name} guruhdan chiqarilsinmi?', { name: s.name }), danger: true }))) return
    try {
      await adminService.removeGroupStudent(group._id, s._id)
      setCurrent((list) => list.filter((x) => x._id !== s._id))
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    }
  }

  const ids = new Set((current || []).map((s) => s._id))

  return (
    <>
      <Modal onClose={onClose} wide>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold">{group.name}</h2>
            <p className="text-sm text-space-400">{t('Guruh o‘quvchilari')}</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-space-700"><X size={20} /></button>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-space-500" />
            <input className="input-field pl-10" placeholder={t('Ism, login yoki telefon bo‘yicha qidirish')} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button
            onClick={() => setAllSubjects((v) => !v)}
            className={`px-3 rounded-xl text-xs font-medium border shrink-0 ${allSubjects ? 'bg-mars-600 border-mars-600 text-white' : 'border-space-700 text-space-300 hover:text-white'}`}
          >
            {t('Barcha fanlar')}
          </button>
        </div>
        <p className="text-[11px] text-space-500 mt-1.5">{t('Faqat ro‘yxatdan o‘tgan o‘quvchilarni qo‘shish mumkin. Yangi o‘quvchi “Arizalar” orqali keladi.')}</p>

        {found && found.length === 0 && (
          <p className="mt-2 text-sm text-space-400 text-center py-3 rounded-xl border border-dashed border-space-700">{t('O‘quvchi topilmadi')}</p>
        )}
        {found && found.length > 0 && (
          <div className="mt-2 rounded-xl border border-space-700 bg-space-900/60 divide-y divide-space-700/60 max-h-56 overflow-y-auto">
            {found.map((s) => (
              <div key={s._id} className="flex items-center gap-3 px-3 py-2">
                <Avatar name={s.name} src={s.avatar} size="w-8 h-8" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{s.name}</p>
                  <p className="text-xs text-space-500 truncate"><span className="font-mono">{s.login || s.email}</span>{s.phone ? ` · ${s.phone}` : ''}</p>
                </div>
                {ids.has(s._id) ? (
                  <span className="text-xs text-space-500">{t('Guruhda')}</span>
                ) : (
                  <button onClick={() => add(s)} className="text-sm px-3 py-1.5 rounded-lg bg-mars-600 hover:bg-mars-500 font-medium">{t('Qo‘shish')}</button>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="mt-5">
          {!current ? (
            <div className="flex justify-center py-8"><Loader2 className="animate-spin text-mars-500" /></div>
          ) : current.length === 0 ? (
            <p className="text-center text-space-400 py-8">{t('Guruhda hali o‘quvchi yo‘q')}</p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-space-500">{t('{n} ta o‘quvchi', { n: current.length })}</p>
              {current.map((s, i) => (
                <div key={s._id} className="flex items-center gap-3 p-3 rounded-xl bg-space-900/40 border border-space-700/60">
                  <span className="w-6 text-center text-xs text-space-500">{i + 1}</span>
                  <Avatar name={s.name} src={s.avatar} size="w-9 h-9" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{s.name}</p>
                    <p className="text-xs text-space-500 truncate">{s.phone || s.email}</p>
                  </div>
                  <button onClick={() => remove(s)} className="p-2 rounded-lg text-space-500 hover:text-red-400 hover:bg-red-500/10" title={t('Guruhdan chiqarish')}><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

    </>
  )
}
