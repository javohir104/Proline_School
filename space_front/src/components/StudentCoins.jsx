import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, Minus, X, Loader2, Coins, Ban, CheckCircle2, ShieldCheck, GraduationCap, User as UserIcon } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { Avatar } from './ui'
import { DIRECTIONS, getDirection } from '../utils/directions'
import { useAuth } from '../context/AuthContext'
import { MONTHS } from '../utils/schedule'
import UserCredentialsSheet from './UserCredentialsSheet'
import { t, errorText } from '../i18n'
import { confirmDialog } from './ConfirmDialog'

const QUICK = [5, 10, 20, 50]

const ROLES = {
  user: { label: 'O‘quvchi', icon: UserIcon, cls: 'text-space-300 bg-space-700/60 border-space-600' },
  teacher: { label: 'Ustoz', icon: GraduationCap, cls: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/40' },
  admin: { label: 'Admin', icon: ShieldCheck, cls: 'text-mars-300 bg-mars-600/15 border-mars-600/40' },
}

const ROLE_TABS = [
  { id: 'user', label: 'O‘quvchilar' },
  { id: 'teacher', label: 'Ustozlar' },
  { id: 'admin', label: 'Adminlar' },
  { id: 'all', label: 'Hammasi' },
]
const REASONS = ['Darsda faol qatnashdi', 'Uy vazifasini bajardi', 'Testdan yaxshi natija', 'Intizom buzildi']

// Ustoz paneli va admin panelida o'quvchilarga coin berish uchun umumiy komponent.
// api: { getStudents(params), giveCoins(id, amount, reason, group?), blockUser?(id, block), changeRole?(id, role) }
// Ustoz rejimida coin ustozga emas, GURUHGA ajratiladi: har guruhning o'z 2 haftalik limiti bor.
// canManage = admin rejimi: bloklash va rolni (o'quvchi/ustoz/admin) o'zgartirish
export default function StudentCoins({ api, canBlock = false, canManage = false }) {
  const { user: me } = useAuth()
  const [roleTab, setRoleTab] = useState('user')
  const [search, setSearch] = useState('')
  const [direction, setDirection] = useState('')
  const [students, setStudents] = useState([])
  const [groups, setGroups] = useState(null) // ustoz guruhlari, har biri { budget: { total, used, remaining, periodEnd } }
  const [groupId, setGroupId] = useState('')
  const [loading, setLoading] = useState(true)
  const [target, setTarget] = useState(null) // { student, sign }
  const [viewing, setViewing] = useState(null) // login/parolni ko'rish uchun tanlangan foydalanuvchi

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.getStudents({
        search: search || undefined,
        direction: direction || undefined,
        group: groupId || undefined,
        role: canManage ? roleTab : undefined,
      })
      setStudents(res.data.students || [])
      if (res.data.groups) setGroups(res.data.groups)
    } catch (err) {
      toast.error(errorText(err, 'O‘quvchilarni yuklab bo‘lmadi'))
    } finally {
      setLoading(false)
    }
  }, [api, search, direction, groupId, roleTab, canManage])

  useEffect(() => {
    const tt = setTimeout(load, 300)
    return () => clearTimeout(tt)
  }, [load])

  const setGroupBudget = (budget) =>
    setGroups((list) => list?.map((g) => (String(g._id) === String(budget.group) ? { ...g, budget } : g)))
  const selectedGroup = groups?.find((g) => g._id === groupId)

  const updateStudent = (id, patch) => setStudents((list) => list.map((s) => (s._id === id ? { ...s, ...patch } : s)))

  const changeRole = async (s, role) => {
    if (role === s.role) return
    const text = t('{name} → {role} qilinsinmi?', { name: s.name, role: t(ROLES[role].label) }) + (role === 'admin' ? '\n' + t('Admin hamma narsani boshqara oladi!') : '')
    if (!(await confirmDialog({ title: 'Rostdan ham davom etmoqchimisiz?', message: text, danger: true }))) return
    try {
      await api.changeRole(s._id, role)
      toast.success(t('{name} endi: {role}', { name: s.name, role: t(ROLES[role].label) }))
      if (roleTab === 'all') updateStudent(s._id, { role })
      else setStudents((list) => list.filter((x) => x._id !== s._id))
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    }
  }

  const toggleBlock = async (s) => {
    try {
      await api.blockUser(s._id, !s.isBlocked)
      updateStudent(s._id, { isBlocked: !s.isBlocked })
      toast.success(s.isBlocked ? t('Blokdan chiqarildi') : t('Bloklandi'))
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    }
  }

  return (
    <div className="space-y-5">
      {canManage && (
        <div className="flex gap-1 p-1 rounded-2xl bg-space-800/70 border border-space-700 w-full sm:w-fit overflow-x-auto">
          {ROLE_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setRoleTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                roleTab === tab.id ? 'bg-mars-600 text-white shadow-lg' : 'text-space-400 hover:text-white'
              }`}
            >
              {t(tab.label)}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-3.5 text-space-500" />
          <input className="input-field pl-10" placeholder={t('Ism, login yoki telefon bo‘yicha qidirish')} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {groups ? (
          <div className="flex gap-2 flex-wrap">
            {[{ _id: '', name: t('Barcha guruhlarim') }, ...groups].map((g) => (
              <button
                key={g._id || 'all'}
                onClick={() => setGroupId(g._id)}
                className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                  groupId === g._id ? 'bg-mars-600 border-mars-600 text-white' : 'border-space-700 text-space-300 hover:text-white'
                }`}
              >
                {g.name}
                {g.budget && (
                  <span className={`ml-1.5 text-xs tabular-nums ${groupId === g._id ? 'text-white/80' : g.budget.remaining <= g.budget.total * 0.15 ? 'text-red-400' : 'text-amber-300'}`}>
                    · {g.budget.remaining}
                  </span>
                )}
              </button>
            ))}
          </div>
        ) : (
        <div className="flex gap-2 flex-wrap">
          {[{ id: '', label: 'Barchasi' }, ...DIRECTIONS].map((d) => (
            <button
              key={d.id || 'all'}
              onClick={() => setDirection(d.id)}
              className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                direction === d.id ? 'bg-mars-600 border-mars-600 text-white' : 'border-space-700 text-space-300 hover:text-white'
              }`}
            >
              {t(d.label)}
            </button>
          ))}
        </div>
        )}
      </div>

      {groups && (selectedGroup ? (
        selectedGroup.budget && <BudgetCard name={selectedGroup.name} budget={selectedGroup.budget} />
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {groups.filter((g) => g.budget).map((g) => <BudgetCard key={g._id} name={g.name} budget={g.budget} compact />)}
        </div>
      ))}

      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-mars-500" size={30} />
          </div>
        ) : students.length === 0 ? (
          <p className="text-center text-space-500 py-16">{t('Hech kim topilmadi')}</p>
        ) : (
          <div className="divide-y divide-space-700/50">
            {students.map((s) => {
              const d = getDirection(s.direction)
              const role = ROLES[s.role] || ROLES.user
              const RoleIcon = role.icon
              const isStudent = !s.role || s.role === 'user'
              const isMe = s._id === me?._id
              return (
                <div key={s._id} className={`flex items-center gap-3 p-3 md:p-4 transition-colors hover:bg-white/[0.03] ${s.isBlocked ? 'opacity-50' : ''}`}>
                  <div
                    role={canManage ? 'button' : undefined}
                    tabIndex={canManage ? 0 : undefined}
                    onClick={canManage ? () => setViewing(s) : undefined}
                    onKeyDown={canManage ? (e) => e.key === 'Enter' && setViewing(s) : undefined}
                    className={`flex items-center gap-3 flex-1 min-w-0 ${canManage ? 'cursor-pointer active:opacity-70' : ''}`}
                    title={canManage ? t('Login va parolni ko‘rish') : undefined}
                  >
                  <Avatar name={s.name} src={s.avatar} user={s} size="w-10 h-10" online={false} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate flex items-center gap-2">
                      {s.name}
                      {canManage && !isStudent && (
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold flex items-center gap-1 ${role.cls}`}>
                          <RoleIcon size={11} /> {t(role.label)}
                        </span>
                      )}
                      {isMe && <span className="text-[10px] text-space-500">(siz)</span>}
                    </p>
                    <p className="text-xs text-space-400 truncate">
                      {isStudent && <><span className={d.text}>{t(d.label)}</span> · </>}
                      {s.login ? <span className="font-mono">{s.login}</span> : s.email}
                      {canManage && s.login && (
                        <> · {t('parol')}: <span className="font-mono text-mars-300">{s.plainPassword || '—'}</span></>
                      )}
                      {s.phone && <> · {s.phone}</>}
                    </p>
                  </div>
                  </div>
                  {canManage && (
                    <select
                      value={s.role || 'user'}
                      disabled={isMe}
                      onChange={(e) => changeRole(s, e.target.value)}
                      className="w-24 sm:w-auto bg-space-800 border border-space-600 rounded-lg text-xs sm:text-sm px-1.5 sm:px-2 py-2 text-white disabled:opacity-40"
                      title={isMe ? t('O‘z rolingizni o‘zgartira olmaysiz') : t('Rolni o‘zgartirish')}
                    >
                      <option value="user">{t('O‘quvchi')}</option>
                      <option value="teacher">{t('Ustoz')}</option>
                      <option value="admin">{t('Admin')}</option>
                    </select>
                  )}
                  {isStudent && (
                  <span className="hidden sm:flex items-center gap-1 text-amber-300 font-semibold tabular-nums w-20 justify-end">
                    <Coins size={15} /> {s.coinBalance}
                  </span>
                  )}
                  <div className="flex gap-1.5">
                    {isStudent && (
                    <>
                    <button
                      onClick={() => setTarget({ student: s, sign: 1 })}
                      className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 flex items-center justify-center"
                      title={t('Coin berish')}
                    >
                      <Plus size={18} />
                    </button>
                    </>
                    )}
                    {canBlock && isStudent && (
                      <button
                        onClick={() => toggleBlock(s)}
                        className="w-9 h-9 rounded-lg bg-space-700 text-space-300 hover:text-white flex items-center justify-center"
                        title={s.isBlocked ? t('Blokdan chiqarish') : t('Bloklash')}
                      >
                        {s.isBlocked ? <CheckCircle2 size={17} /> : <Ban size={17} />}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {viewing && <UserCredentialsSheet user={viewing} onClose={() => setViewing(null)} />}
      </AnimatePresence>

      <AnimatePresence>
        {target && (
          <CoinModal
            target={target}
            groups={groups}
            defaultGroup={groupId}
            onClose={() => setTarget(null)}
            onDone={(balance, newBudget) => {
              updateStudent(target.student._id, { coinBalance: balance })
              if (newBudget) setGroupBudget(newBudget)
              setTarget(null)
            }}
            giveCoins={api.giveCoins}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

// Guruhning 2 haftalik coin limiti
function BudgetCard({ name, budget, compact = false }) {
  const pct = Math.min(100, Math.round((budget.used / budget.total) * 100))
  const [, m, d] = budget.periodEnd.split('-').map(Number)
  const until = `${d} ${t(MONTHS[m - 1])}`
  const low = budget.remaining <= budget.total * 0.15
  return (
    <div className={`glass-card flex gap-4 ${compact ? 'p-4 items-center' : 'p-4 md:p-5 flex-col sm:flex-row sm:items-center'}`}>
      <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0"><Coins size={22} /></div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-semibold">
            {name} · <span className={low ? 'text-red-400' : 'text-amber-300'}>{t('{n} coin qoldi', { n: budget.remaining })}</span>
          </p>
          <p className={`text-xs text-space-400 ${compact ? 'w-full' : ''}`}>{t('{used} / {total} berildi · {date} gacha', { used: budget.used, total: budget.total, date: until })}</p>
        </div>
        <div className="h-2 rounded-full bg-space-700 mt-2 overflow-hidden">
          <div className={`h-full rounded-full ${low ? 'bg-red-500' : 'bg-gradient-to-r from-amber-400 to-amber-500'}`} style={{ width: `${pct}%` }} />
        </div>
        {!compact && <p className="text-[11px] text-space-500 mt-1.5">{t('Guruhning 2 haftalik limiti. Yangi davrda yana {n} ga tiklanadi.', { n: budget.total })}</p>}
      </div>
    </div>
  )
}

function CoinModal({ target, groups, defaultGroup, onClose, onDone, giveCoins }) {
  const { student, sign } = target
  // Ustoz: o'quvchi o'qiydigan (va ustozga biriktirilgan) guruhlar — coin shulardan birining limitidan beriladi
  const options = groups ? groups.filter((g) => student.groupIds?.includes(String(g._id))) : null
  const [groupId, setGroupId] = useState(() =>
    options?.some((g) => g._id === defaultGroup) ? defaultGroup : options?.[0]?._id || ''
  )
  const group = options?.find((g) => g._id === groupId)
  const [amount, setAmount] = useState(10)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const giving = sign > 0
  // Ustoz coin berayotganda — guruh limiti qoldig'i; olayotganda — o'quvchi balansi
  const max = giving ? (options ? group?.budget?.remaining ?? 0 : null) : student.coinBalance

  const submit = async (e) => {
    e.preventDefault()
    const value = Math.abs(parseInt(amount, 10))
    if (options && !group) return toast.error(t('Guruhni tanlang'))
    if (!value) return toast.error(t('Miqdorni kiriting'))
    if (max !== null && value > max) return toast.error(t('Ko‘pi bilan {n} coin', { n: max }))
    if (reason.trim().length < 2) return toast.error(t('Sababini yozing'))
    setSaving(true)
    try {
      const res = await giveCoins(student._id, sign * value, reason.trim(), group?._id)
      toast.success(`${student.name}: ${giving ? '+' : '−'}${value} coin`)
      onDone(res.data.user.coinBalance, res.data.budget)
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
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <motion.form
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="w-full max-w-md bg-space-800 border border-space-700 rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className={`text-xl font-bold ${giving ? 'text-emerald-400' : 'text-red-400'}`}>{giving ? t('Coin berish') : t('Coin olish')}</h2>
            <p className="text-sm text-space-400 mt-0.5">
              {student.name} · {t('balans:')} <b className="text-amber-300">{student.coinBalance}</b>
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-space-700">
            <X size={20} />
          </button>
        </div>

        {options && (
          <div className="space-y-2">
            <p className="text-xs text-space-400">{t('Qaysi guruh limitidan?')}</p>
            {options.length === 0 ? (
              <p className="text-sm text-red-400">{t('Bu o‘quvchi sizning guruhingizda emas')}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {options.map((g) => (
                  <button
                    key={g._id}
                    type="button"
                    onClick={() => setGroupId(g._id)}
                    className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                      groupId === g._id ? 'bg-mars-600 border-mars-600 text-white' : 'border-space-700 text-space-300 hover:text-white'
                    }`}
                  >
                    {g.name} <span className={`text-xs tabular-nums ${groupId === g._id ? 'text-white/80' : 'text-amber-300'}`}>· {t('{n} coin qoldi', { n: g.budget?.remaining ?? 0 })}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setAmount((a) => Math.max(1, (parseInt(a, 10) || 0) - 1))} className="w-12 h-12 rounded-xl bg-space-700 hover:bg-space-600 flex items-center justify-center">
              <Minus size={20} />
            </button>
            <input
              type="number"
              min={1}
              max={max ?? undefined}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input-field text-center text-2xl font-bold tabular-nums"
            />
            <button type="button" onClick={() => setAmount((a) => (parseInt(a, 10) || 0) + 1)} className="w-12 h-12 rounded-xl bg-space-700 hover:bg-space-600 flex items-center justify-center">
              <Plus size={20} />
            </button>
          </div>
          <div className="flex gap-2 mt-3">
            {QUICK.map((q) => (
              <button
                key={q}
                type="button"
                disabled={max !== null && q > max}
                onClick={() => setAmount(q)}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold border disabled:opacity-30 ${
                  Number(amount) === q ? 'border-mars-500 bg-mars-600/20 text-mars-300' : 'border-space-700 text-space-300 hover:text-white'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <input className="input-field" placeholder={t('Sabab (o‘quvchi ko‘radi)')} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} />
          <div className="flex flex-wrap gap-1.5">
            {REASONS.map((r) => (
              <button key={r} type="button" onClick={() => setReason(t(r))} className="text-xs px-2.5 py-1 rounded-full bg-space-700 text-space-300 hover:text-white">
                {t(r)}
              </button>
            ))}
          </div>
        </div>

        <button type="submit" disabled={saving} className={`w-full py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2 ${giving ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'} disabled:opacity-50`}>
          {saving && <Loader2 size={18} className="animate-spin" />}
          {t(giving ? '+{n} coin berish' : '−{n} coin olish', { n: Math.abs(parseInt(amount, 10) || 0) })}
        </button>
      </motion.form>
    </motion.div>
  )
}
