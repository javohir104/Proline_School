import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Loader2, Trash2, GraduationCap, Coins, ExternalLink, Pencil } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { adminService } from '../services'
import { Avatar } from '../components/ui'
import GrantHistory from './GrantHistory'
import CredentialsCard from '../components/CredentialsCard'
import UserCredentialsSheet from '../components/UserCredentialsSheet'
import { ModalShell, formatPhone } from '../components/StudentFormModal'
import { t, errorText } from '../i18n'
import { DIRECTIONS, getDirection } from '../utils/directions'
import { confirmDialog } from '../components/ConfirmDialog'

export default function AdminTeachers() {
  const [teachers, setTeachers] = useState(null)
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)

  const load = () =>
    adminService
      .getTeachers()
      .then((res) => setTeachers(res.data.teachers || []))
      .catch(() => setTeachers([]))

  useEffect(() => {
    load()
  }, [])

  const remove = async (tc) => {
    if (!(await confirmDialog({ title: 'Rostdan ham davom etmoqchimisiz?', message: t('{name} ustozlikdan olinsinmi? U panelga kira olmaydi.', { name: tc.name }), danger: true }))) return
    try {
      await adminService.removeTeacher(tc._id)
      toast.success(t('Ustoz o‘chirildi'))
      load()
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('Ustozlar')}</h1>
          <p className="text-space-400 text-sm flex items-center gap-1.5">
            {t('Ustozlar')} <b className="text-emerald-400">core</b> {t('paneliga kirib o‘quvchilarga coin beradi')}
            <ExternalLink size={13} />
          </p>
        </div>
        <button onClick={() => setAdding(true)} className="mars-btn gap-2">
          <Plus size={18} /> {t('Ustoz qo‘shish')}
        </button>
      </div>

      {!teachers ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-mars-500" size={30} /></div>
      ) : teachers.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <GraduationCap className="mx-auto text-space-600" size={44} />
          <p className="text-space-400 mt-3">{t('Hali ustoz qo‘shilmagan')}</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {teachers.map((tc) => (
            <motion.div key={tc._id} whileHover={{ y: -3 }} className="glass-card p-5">
              <div className="flex items-start gap-3">
                <button type="button" onClick={() => setViewing(tc)} className="flex items-start gap-3 flex-1 min-w-0 text-left active:opacity-70" title={t('Login va parolni ko‘rish')}>
                <Avatar name={tc.name} size="w-12 h-12" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{tc.name}</p>
                  {(() => {
                    const d = getDirection(tc.direction)
                    return <span className={`inline-block mt-1 text-[11px] px-2 py-0.5 rounded-full ${d.bg} ${d.text}`}>{t('{subject} ustozi', { subject: t(d.label) })}</span>
                  })()}
                  <p className="text-xs text-space-400 truncate"><span className="font-mono">{tc.login || tc.email}</span>{tc.login ? <> · {t('parol')}: <span className="font-mono text-mars-300">{tc.plainPassword || '—'}</span></> : null}{tc.phone ? ` · ${tc.phone}` : ''}</p>
                </div>
                </button>
                <button onClick={() => setEditing(tc)} className="p-2 rounded-lg text-space-500 hover:text-white hover:bg-space-700" title={t('Tahrirlash')}>
                  <Pencil size={16} />
                </button>
                <button onClick={() => remove(tc)} className="p-2 rounded-lg text-space-500 hover:text-red-400 hover:bg-red-500/10" title={t('O‘chirish')}>
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-4">
                <div className="rounded-xl bg-space-800/60 p-3">
                  <p className="text-[11px] text-space-400">{t('Bergan coin')}</p>
                  <p className="font-bold text-amber-300 flex items-center gap-1"><Coins size={14} /> {tc.coinsGiven}</p>
                </div>
                <div className="rounded-xl bg-space-800/60 p-3">
                  <p className="text-[11px] text-space-400">{t('Amallar')}</p>
                  <p className="font-bold">{tc.grants}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <GrantHistory service={adminService} all />

      <AnimatePresence>
        {viewing && <UserCredentialsSheet user={viewing} onClose={() => setViewing(null)} />}
      </AnimatePresence>

      <AnimatePresence>
        {adding && <TeacherModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); load() }} />}
        {editing && <EditTeacherModal teacher={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />}
      </AnimatePresence>
    </div>
  )
}

function TeacherModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', phone: '+998', direction: '' })
  const [saving, setSaving] = useState(false)
  const [created, setCreated] = useState(null)

  const submit = async (e) => {
    e.preventDefault()
    const digits = form.phone.replace(/\D/g, '')
    if (digits.length !== 12) return toast.error(t('Telefon raqamni to‘liq kiriting'))
    if (!form.direction) return toast.error(t('Ustoz qaysi fandan dars berishini tanlang'))
    setSaving(true)
    try {
      const res = await adminService.createTeacher({ name: form.name.trim(), phone: `+${digits}`, direction: form.direction })
      toast.success(t('Ustoz qo‘shildi'))
      setCreated(res.data)
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  if (created) {
    return (
      <ModalShell title={t('Akkaunt ochildi')} onClose={onSaved}>
        <CredentialsCard name={created.teacher?.name} credentials={created.credentials} />
        <button onClick={onSaved} className="mars-btn w-full mt-3">{t('Tayyor')}</button>
      </ModalShell>
    )
  }

  return (
    <ModalShell title={t('Yangi ustoz')} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <input className="input-field" placeholder={t('Ism familiya')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} />
        <input className="input-field font-semibold" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: formatPhone(e.target.value) })} />
        <SubjectPicker value={form.direction} onChange={(direction) => setForm({ ...form, direction })} />
        <p className="text-xs text-space-400 rounded-lg bg-space-900/60 border border-space-700 p-3">
          {t('Login (8 ta raqam) va parol (5 ta raqam) avtomatik yaratiladi.')}
        </p>
        <button type="submit" disabled={saving} className="mars-btn w-full gap-2">
          {saving && <Loader2 size={18} className="animate-spin" />} {t('Qo‘shish')}
        </button>
      </form>
    </ModalShell>
  )
}

// Ustoz qaysi fandan dars beradi
function SubjectPicker({ value, onChange }) {
  return (
    <div className="space-y-2">
      <span className="text-xs text-space-400">{t('Qaysi fandan dars beradi?')}</span>
      <div className="grid grid-cols-3 gap-2">
        {DIRECTIONS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => onChange(d.id)}
            className={`px-2 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
              value === d.id ? `${d.ring} ${d.bg} ${d.text}` : 'border-space-700 text-space-300 hover:border-space-500'
            }`}
          >
            {t(d.label)}
          </button>
        ))}
      </div>
    </div>
  )
}

function EditTeacherModal({ teacher, onClose, onSaved }) {
  const [form, setForm] = useState({ name: teacher.name, phone: formatPhone(teacher.phone || ''), direction: teacher.direction })
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const digits = form.phone.replace(/\D/g, '')
    if (digits.length !== 12 && digits !== '998') return toast.error(t('Telefon raqamni to‘liq kiriting'))
    if (form.direction !== teacher.direction && !(await confirmDialog({ title: 'Rostdan ham davom etmoqchimisiz?', message: t('Fan o‘zgarsa, ustoz boshqa fandagi guruhlardan olib tashlanadi. Davom etilsinmi?'), danger: true }))) return
    setSaving(true)
    try {
      await adminService.updateTeacher(teacher._id, { name: form.name.trim(), phone: digits.length === 12 ? `+${digits}` : '', direction: form.direction })
      toast.success(t('Saqlandi'))
      onSaved()
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title={t('Ustozni tahrirlash')} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <input className="input-field" placeholder={t('Ism familiya')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} />
        <input className="input-field font-semibold" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: formatPhone(e.target.value) })} />
        <SubjectPicker value={form.direction} onChange={(direction) => setForm({ ...form, direction })} />
        <button type="submit" disabled={saving} className="mars-btn w-full gap-2">
          {saving && <Loader2 size={18} className="animate-spin" />} {t('Saqlash')}
        </button>
      </form>
    </ModalShell>
  )
}
