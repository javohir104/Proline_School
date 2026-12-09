import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Pencil, Trash2, X, Loader2, Search, Check } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { adminService } from '../services'
import { MarsCard } from '../components/ui'
import { DIRECTIONS, getDirection } from '../utils/directions'
import { t, errorText } from '../i18n'
import { confirmDialog } from '../components/ConfirmDialog'

const EMPTY = { direction: 'math', text: '', code: '', options: ['', '', '', ''], correctIndex: 0, difficulty: 'easy', isActive: true }
const DIFFICULTY = { easy: 'Oson', medium: 'O‘rta', hard: 'Qiyin' }

export default function AdminQuestions() {
  const [direction, setDirection] = useState('')
  const [search, setSearch] = useState('')
  const [data, setData] = useState({ questions: [], counts: {}, total: 0 })
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null) // null | {..question}

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminService.getBattleQuestions({ direction: direction || undefined, search: search || undefined, limit: 100 })
      setData(res.data)
    } catch (err) {
      toast.error(errorText(err, 'Savollarni yuklab bo‘lmadi'))
    } finally {
      setLoading(false)
    }
  }, [direction, search])

  useEffect(() => {
    const tt = setTimeout(load, 300)
    return () => clearTimeout(tt)
  }, [load])

  const remove = async (q) => {
    if (!(await confirmDialog({ title: 'Rostdan ham davom etmoqchimisiz?', message: t('"{text}" savolini o‘chirasizmi?', { text: q.text.slice(0, 60) }), danger: true }))) return
    try {
      await adminService.deleteBattleQuestion(q._id)
      toast.success(t('O‘chirildi'))
      load()
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('Battle savollari')}</h1>
          <p className="text-space-400 text-sm">{t('Har bir yo‘nalishda kamida 5 ta faol savol bo‘lishi kerak')}</p>
        </div>
        <button onClick={() => setEditing({ ...EMPTY, direction: direction || 'math' })} className="mars-btn gap-2">
          <Plus size={18} /> {t('Yangi savol')}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {DIRECTIONS.map((d) => (
          <div key={d.id} className={`p-4 rounded-2xl border ${d.ring} ${d.bg}`}>
            <p className={`text-sm font-semibold ${d.text}`}>{t(d.label)}</p>
            <p className="text-2xl font-bold mt-1">{data.counts?.[d.id] ?? 0}</p>
            <p className="text-xs text-space-400">savol</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-3.5 text-space-500" />
          <input className="input-field pl-10" placeholder={t('Savol matni bo‘yicha qidirish')} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-2 flex-wrap">
          {[{ id: '', label: 'Barchasi' }, ...DIRECTIONS].map((d) => (
            <button
              key={d.id || 'all'}
              onClick={() => setDirection(d.id)}
              className={`px-4 py-2 rounded-xl text-sm font-medium border ${
                direction === d.id ? 'bg-mars-600 border-mars-600 text-white' : 'border-space-700 text-space-300 hover:text-white'
              }`}
            >
              {t(d.label)}
            </button>
          ))}
        </div>
      </div>

      <MarsCard padding="p-0" className="overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-mars-500" size={30} />
          </div>
        ) : data.questions.length === 0 ? (
          <p className="text-center text-space-500 py-16">{t('Savollar yo‘q. “Yangi savol” tugmasi orqali qo‘shing yoki backend\'da')} <code>{t('npm run seed:battle')}</code> {t('ni ishga tushiring.')}</p>
        ) : (
          <div className="divide-y divide-space-700/50">
            {data.questions.map((q) => {
              const d = getDirection(q.direction)
              return (
                <div key={q._id} className="p-4 flex items-start gap-4 hover:bg-space-800/40">
                  <span className={`text-[11px] font-bold px-2 py-1 rounded-md border shrink-0 ${d.ring} ${d.bg} ${d.text}`}>{t(d.label)}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{q.text}</p>
                    {q.code && <pre className="mt-2 p-2 rounded-lg bg-space-900/60 text-xs text-space-200 whitespace-pre-wrap font-sans">{q.code}</pre>}
                    <p className="text-xs text-space-400 mt-2">
                      {t('Javob:')} <span className="text-emerald-400">{q.options[q.correctIndex]}</span> · {t(DIFFICULTY[q.difficulty])}
                      {!q.isActive && <span className="text-red-400"> {t('· nofaol')}</span>}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => setEditing({ ...q })} className="p-2 rounded-lg hover:bg-space-700 text-space-300" title={t('Tahrirlash')}>
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => remove(q)} className="p-2 rounded-lg hover:bg-red-500/15 text-red-400" title={t('O‘chirish')}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </MarsCard>

      <AnimatePresence>
        {editing && (
          <QuestionModal
            initial={editing}
            onClose={() => setEditing(null)}
            onSaved={() => {
              setEditing(null)
              load()
            }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function QuestionModal({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial)
  const [saving, setSaving] = useState(false)
  const isEdit = Boolean(initial._id)

  const setOption = (i, value) => setForm((f) => ({ ...f, options: f.options.map((o, idx) => (idx === i ? value : o)) }))
  const addOption = () => setForm((f) => (f.options.length < 6 ? { ...f, options: [...f.options, ''] } : f))
  const removeOption = (i) =>
    setForm((f) => {
      if (f.options.length <= 2) return f
      const options = f.options.filter((_, idx) => idx !== i)
      const correctIndex = f.correctIndex === i ? 0 : f.correctIndex > i ? f.correctIndex - 1 : f.correctIndex
      return { ...f, options, correctIndex }
    })

  const submit = async (e) => {
    e.preventDefault()
    const options = form.options.map((o) => o.trim())
    if (!form.text.trim()) return toast.error(t('Savol matnini kiriting'))
    if (options.some((o) => !o)) return toast.error(t('Barcha variantlarni to‘ldiring'))
    const payload = {
      direction: form.direction,
      text: form.text.trim(),
      code: form.code || '',
      options,
      correctIndex: form.correctIndex,
      difficulty: form.difficulty,
      isActive: form.isActive,
    }
    setSaving(true)
    try {
      if (isEdit) await adminService.updateBattleQuestion(initial._id, payload)
      else await adminService.createBattleQuestion(payload)
      toast.success(isEdit ? t('Saqlandi') : t('Savol qo‘shildi'))
      onSaved()
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start md:items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <motion.form
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 30, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="w-full max-w-2xl bg-space-800 border border-space-700 rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{isEdit ? t('Savolni tahrirlash') : t('Yangi savol')}</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-space-700">
            <X size={20} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1.5">
            <span className="text-sm text-space-300">{t('Yo‘nalish')}</span>
            <select className="input-field" value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value })}>
              {DIRECTIONS.map((d) => (
                <option key={d.id} value={d.id}>{t(d.label)}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm text-space-300">{t('Qiyinlik')}</span>
            <select className="input-field" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
              {Object.entries(DIFFICULTY).map(([k, v]) => (
                <option key={k} value={k}>{t(v)}</option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-sm text-space-300">{t('Savol matni')}</span>
          <textarea className="input-field min-h-[80px]" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} maxLength={1000} />
        </label>

        <label className="block space-y-1.5">
          <span className="text-sm text-space-300">{t('Qo‘shimcha matn / misol (ixtiyoriy)')}</span>
          <textarea
            className="input-field min-h-[90px] text-sm"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder={t('Masalan: matn parchasi yoki misol')}
          />
        </label>

        <div className="space-y-2">
          <span className="text-sm text-space-300">{t('Variantlar (to‘g‘ri javobni belgilang)')}</span>
          {form.options.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, correctIndex: i })}
                className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                  form.correctIndex === i ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400' : 'border-space-600 text-space-400'
                }`}
                title={t('To‘g‘ri javob')}
              >
                {form.correctIndex === i ? <Check size={18} /> : String.fromCharCode(65 + i)}
              </button>
              <input className="input-field" value={opt} onChange={(e) => setOption(i, e.target.value)} placeholder={`${String.fromCharCode(65 + i)} variant`} />
              <button type="button" onClick={() => removeOption(i)} className="p-2 text-space-500 hover:text-red-400" disabled={form.options.length <= 2}>
                <X size={16} />
              </button>
            </div>
          ))}
          {form.options.length < 6 && (
            <button type="button" onClick={addOption} className="text-sm text-mars-400 hover:text-mars-300 flex items-center gap-1">
              <Plus size={14} /> {t('Variant qo‘shish')}
            </button>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm text-space-300">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
          {t('Faol (battle\'larda chiqadi)')}
        </label>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="mars-btn-outline">{t('Bekor qilish')}</button>
          <button type="submit" disabled={saving} className="mars-btn gap-2">
            {saving && <Loader2 size={18} className="animate-spin" />}
            {t('Saqlash')}
          </button>
        </div>
      </motion.form>
    </motion.div>
  )
}
