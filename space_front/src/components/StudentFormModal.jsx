import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { X, Loader2 } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { adminService } from '../services'
import { DIRECTIONS } from '../utils/directions'
import CredentialsCard from './CredentialsCard'
import { t, errorText } from '../i18n'

export const formatPhone = (value) => {
  const d = value.replace(/\D/g, '').replace(/^998/, '').slice(0, 9)
  const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean)
  return `+998 ${parts.join(' ')}`.trim()
}

export function ModalShell({ title, onClose, children, wide }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ y: 20, scale: 0.97 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 20, scale: 0.97 }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'} bg-space-800 border border-space-700 rounded-2xl p-6 max-h-[90vh] overflow-y-auto`}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-space-700"><X size={20} /></button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  )
}

// Admin yangi o'quvchi qo'shadi: ism + telefon. Login (8 raqam) va parol (5 raqam) avtomatik.
// application berilsa — ariza tasdiqlanadi (ism/telefon/fan arizadan olinadi).
// Arizani tasdiqlash: akkaunt ochiladi, login/parolni admin o'quvchiga uchrashganda beradi
export default function StudentFormModal({ onClose, onSaved, groupId, direction, application }) {
  const [groups, setGroups] = useState([])
  const [form, setForm] = useState({
    name: application?.name || '',
    phone: formatPhone(application?.phone || ''),
    direction: application?.direction || direction || 'math',
    groupId: groupId || '',
  })
  const [saving, setSaving] = useState(false)
  const [created, setCreated] = useState(null)

  useEffect(() => {
    if (groupId) return
    adminService.getGroups().then((res) => setGroups(res.data.groups || [])).catch(() => {})
  }, [groupId])

  const submit = async (e) => {
    e.preventDefault()
    const digits = form.phone.replace(/\D/g, '')
    if (digits.length !== 12 && digits !== '998') return toast.error(t('Telefon raqamni to‘liq kiriting'))
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        phone: digits.length === 12 ? `+${digits}` : undefined,
        direction: form.direction,
        groupId: form.groupId || undefined,
      }
      const res = await adminService.approveApplication(application._id, payload)
      toast.success(t('Ariza tasdiqlandi'))
      setCreated(res.data)
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  const finish = () => onSaved?.(created.student)

  if (created) {
    return (
      <ModalShell title={t('Akkaunt ochildi')} onClose={finish}>
        <CredentialsCard name={created.student?.name} credentials={created.credentials} />
        <button onClick={finish} className="mars-btn w-full mt-3">{t('Tayyor')}</button>
      </ModalShell>
    )
  }

  const groupOptions = groups.filter((g) => g.direction === form.direction)

  return (
    <ModalShell title={t(application ? 'Arizani tasdiqlash' : 'Yangi o‘quvchi')} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <label className="block space-y-1">
          <span className="text-xs text-space-400">{t('Ism familiya')}</span>
          <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-space-400">{t('Telefon raqam')}</span>
          <input className="input-field font-semibold" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: formatPhone(e.target.value) })} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-space-400">{t('Fan')}</span>
          <select className="input-field" value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value, groupId: groupId || '' })}>
            {DIRECTIONS.map((d) => <option key={d.id} value={d.id}>{t(d.label)}</option>)}
          </select>
        </label>
        {!groupId && (
          <label className="block space-y-1">
            <span className="text-xs text-space-400">{t('Guruh')}</span>
            <select className="input-field" value={form.groupId} onChange={(e) => setForm({ ...form, groupId: e.target.value })}>
              <option value="">{t('Guruhsiz (keyin qo‘shaman)')}</option>
              {groupOptions.map((g) => <option key={g._id} value={g._id}>{g.name}</option>)}
            </select>
          </label>
        )}
        <p className="text-xs text-space-400 rounded-lg bg-space-900/60 border border-space-700 p-3">
          {t('Login (8 ta raqam) va parol (5 ta raqam) avtomatik yaratiladi.')}
        </p>
        <button type="submit" disabled={saving} className="mars-btn w-full gap-2">
          {saving && <Loader2 size={18} className="animate-spin" />} {t(application ? 'Tasdiqlash va akkaunt ochish' : 'Qo‘shish')}
        </button>
      </form>
    </ModalShell>
  )
}
