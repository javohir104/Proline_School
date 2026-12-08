import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { User, Lock, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { authService } from '../services'
import { useAuth } from '../context/AuthContext'
import { getPanelFromHost } from '../utils/panel'
import { t, errorText } from '../i18n'

const PANEL_TITLE = { admin: 'Admin paneli', teacher: 'Ustozlar paneli', student: 'Tizimga kirish' }

export default function Login() {
  const [form, setForm] = useState({ login: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { login } = useAuth()

  // Login va parolga klaviaturadagi istalgan belgi yoziladi (harf, raqam, belgilar).

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await authService.login({ login: form.login.trim(), password: form.password })
      login(res.data.user, res.data.token)
      toast.success(t('Xush kelibsiz!'))
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(errorText(err, 'Kirishda xatolik'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full">
      <h2 className="text-3xl font-extrabold tracking-tight">{t(PANEL_TITLE[getPanelFromHost()])}</h2>
      <p className="text-space-400 mt-2">{t('Admin bergan login va parolni kiriting')}</p>

      <form onSubmit={handleSubmit} className="space-y-5 mt-8">
        <div className="space-y-2">
          <label className="text-sm font-medium text-space-300">{t('Login')}</label>
          <div className="relative">
            <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-space-400" />
            <input
              value={form.login}
              onChange={(e) => setForm({ ...form, login: e.target.value })}
              className="input-field pl-11 tracking-[0.2em] font-semibold placeholder:tracking-normal placeholder:font-normal"
              placeholder={t('Loginni kiriting')}
              inputMode="text"
              name="login-field"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={100}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-space-300">{t('Parol')}</label>
          <div className="relative">
            <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-space-400" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="input-field pl-11 pr-11 tracking-[0.3em] font-semibold placeholder:tracking-normal placeholder:font-normal"
              placeholder={t('Parolni kiriting')}
              inputMode="text"
              name="password-field"
              autoComplete="new-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-space-400 hover:text-white" title={t(showPassword ? 'Yashirish' : 'Ko‘rsatish')}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className="mars-btn w-full gap-2">
          {loading ? <Loader2 size={20} className="animate-spin" /> : <ArrowRight size={20} />}
          {t('Kirish')}
        </button>

        <div className="rounded-xl border border-space-700 bg-space-800/60 p-4 text-sm text-space-300 text-center">
          {t('Hisobingiz yo‘qmi?')}{' '}
          <Link to="/register" className="text-mars-400 font-semibold hover:text-mars-300">
            {t('Ariza qoldiring')}
          </Link>
        </div>
      </form>
    </motion.div>
  )
}
