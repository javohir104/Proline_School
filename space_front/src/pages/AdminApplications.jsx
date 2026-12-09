import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Phone, Check, X, Inbox, Clock } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { adminService } from '../services'
import { Avatar } from '../components/ui'
import StudentFormModal from '../components/StudentFormModal'
import { getDirection } from '../utils/directions'
import { t, errorText, getLocale } from '../i18n'
import { confirmDialog } from '../components/ConfirmDialog'

const TABS = [
  { id: 'pending', label: 'Yangi' },
  { id: 'approved', label: 'Tasdiqlangan' },
  { id: 'rejected', label: 'Rad etilgan' },
]

const timeAgo = (date) =>
  new Date(date).toLocaleString(getLocale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function AdminApplications() {
  const [tab, setTab] = useState('pending')
  const [list, setList] = useState(null)
  const [approving, setApproving] = useState(null)

  const load = useCallback(() => {
    setList(null)
    return adminService
      .getApplications({ status: tab })
      .then((res) => setList(res.data.applications || []))
      .catch(() => setList([]))
  }, [tab])

  useEffect(() => {
    load()
  }, [load])

  const changed = () => {
    window.dispatchEvent(new Event('applications-changed'))
    load()
  }

  const reject = async (a) => {
    if (!(await confirmDialog({ title: 'Rostdan ham davom etmoqchimisiz?', message: t('{name} arizasi rad etilsinmi?', { name: a.name }), danger: true }))) return
    try {
      await adminService.rejectApplication(a._id)
      toast.success(t('Rad etildi'))
      changed()
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('Arizalar')}</h1>
        <p className="text-space-400 text-sm">{t('Ro‘yxatdan o‘tganlar shu yerga tushadi. Qo‘ng‘iroq qiling, so‘ng tasdiqlang — login va parol avtomatik yaratiladi.')}</p>
      </div>

      <div className="flex gap-2">
        {TABS.map((x) => (
          <button
            key={x.id}
            onClick={() => setTab(x.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium ${tab === x.id ? 'bg-mars-600 text-white' : 'bg-space-800 text-space-400 hover:text-white'}`}
          >
            {t(x.label)}
          </button>
        ))}
      </div>

      {!list ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-mars-500" size={30} /></div>
      ) : list.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Inbox className="mx-auto text-space-600" size={44} />
          <p className="text-space-400 mt-3">{t('Ariza yo‘q')}</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {list.map((a) => {
            const dir = getDirection(a.direction)
            return (
              <motion.div key={a._id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5 flex flex-col">
                <div className="flex items-start gap-3">
                  <Avatar name={a.name} size="w-11 h-11" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{a.name}</p>
                    <span className={`inline-block mt-1 text-[11px] px-2 py-0.5 rounded-full ${dir.bg} ${dir.text}`}>{t(dir.label)}</span>
                  </div>
                </div>
                <a href={`tel:${a.phone}`} className="mt-4 flex items-center gap-2 px-3 py-2.5 rounded-xl bg-space-900/60 border border-space-700 hover:border-mars-500 font-semibold tracking-wide">
                  <Phone size={16} className="text-mars-400" /> {a.phone}
                </a>
                <p className="text-xs text-space-500 mt-3 flex items-center gap-1.5"><Clock size={12} /> {timeAgo(a.createdAt)}</p>
                {a.status === 'pending' ? (
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    <button onClick={() => reject(a)} className="px-3 py-2.5 rounded-xl bg-space-700/60 hover:bg-red-500/15 hover:text-red-300 text-sm font-medium flex items-center justify-center gap-1.5">
                      <X size={16} /> {t('Rad etish')}
                    </button>
                    <button onClick={() => setApproving(a)} className="px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold flex items-center justify-center gap-1.5">
                      <Check size={16} /> {t('Tasdiqlash')}
                    </button>
                  </div>
                ) : a.status === 'approved' ? (
                  a.user?.login ? (
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-2">
                        <p className="text-[11px] text-emerald-300/80">{t('Login')}</p>
                        <p className="font-mono font-bold tracking-wider select-all">{a.user.login}</p>
                      </div>
                      <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-2">
                        <p className="text-[11px] text-emerald-300/80">{t('Parol')}</p>
                        <p className="font-mono font-bold tracking-wider select-all">{a.user.plainPassword || '—'}</p>
                      </div>
                      {!a.user.plainPassword && <p className="col-span-2 text-[11px] text-space-500">{t('Bu akkaunt eski: parol saqlanmagan.')}</p>}
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-emerald-400">✓ {t('Tasdiqlangan')}</p>
                  )
                ) : (
                  <p className="mt-4 text-sm text-red-400">{t('Rad etilgan')}</p>
                )}
              </motion.div>
            )
          })}
        </div>
      )}

      <AnimatePresence>
        {approving && (
          <StudentFormModal
            application={approving}
            onClose={() => setApproving(null)}
            onSaved={() => { setApproving(null); changed() }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
