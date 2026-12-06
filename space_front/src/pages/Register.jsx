import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { User, Phone, Loader2, Send, CheckCircle2, ArrowLeft } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { authService } from '../services'
import { DIRECTIONS } from '../utils/directions'
import { t, errorText } from '../i18n'

// +998 90 123 45 67 ko'rinishida
const formatPhone = (value) => {
  const d = value.replace(/\D/g, '').replace(/^998/, '').slice(0, 9)
  const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean)
  return `+998 ${parts.join(' ')}`.trim()
}

// Ro'yxatdan o'tish = ariza: ism + telefon. Admin tasdiqlagach login va parol beriladi.
export default function Register() {
  const [form, setForm] = useState({ name: '', phone: '+998 ', direction: '' })
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const digits = form.phone.replace(/\D/g, '')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (digits.length !== 12) return toast.error(t('Telefon raqamni to‘liq kiriting'))
    if (!form.direction) return toast.error(t('Qaysi fanni o‘qishingizni tanlang'))
    setLoading(true)
    try {
      await authService.register({ name: form.name.trim(), phone: `+${digits}`, direction: form.direction })
      setSent(true)
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.1 }}
          className="w-20 h-20 mx-auto rounded-full bg-emerald-500/15 border-2 border-emerald-500/50 flex items-center justify-center"
        >
          <CheckCircle2 size={40} className="text-emerald-400" />
        </motion.div>
        <h2 className="text-2xl font-extrabold mt-6">{t('Arizangiz qabul qilindi!')}</h2>
        <p className="text-space-300 mt-3">
          {t('Login va parol olish uchun ProLine o‘quv markaziga kelib, admin bilan uchrashing.')}
        </p>
        <div className="mt-5 rounded-2xl border border-mars-500/30 bg-mars-600/10 p-4 text-left text-sm space-y-2">
          <p className="flex gap-2"><span className="text-mars-300 font-bold">1.</span> {t('Markazga kelib admin bilan uchrashasiz')}</p>
          <p className="flex gap-2"><span className="text-mars-300 font-bold">2.</span> {t('Admin sizga login va parol beradi — shu bilan saytga kirasiz')}</p>
        </div>
        <Link to="/login" className="mars-btn mt-8 gap-2">
          <ArrowLeft size={18} /> {t('Kirish sahifasiga')}
        </Link>
      </motion.div>
    )
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full">
      <h2 className="text-3xl font-extrabold tracking-tight">{t('Ro‘yxatdan o‘tish')}</h2>
      <p className="text-space-400 mt-2">{t('Ism va telefoningizni qoldiring — admin siz bilan bog‘lanadi')}</p>

      <form onSubmit={handleSubmit} className="space-y-5 mt-8">
        <div className="space-y-2">
          <label className="text-sm font-medium text-space-300">{t('Ism familiya')}</label>
          <div className="relative">
            <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-space-400" />
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field pl-11"
              placeholder={t('Ism familiya')}
              autoComplete="name"
              minLength={2}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-space-300">{t('Telefon raqam')}</label>
          <div className="relative">
            <Phone size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-space-400" />
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: formatPhone(e.target.value) })}
              className="input-field pl-11 font-semibold tracking-wide"
              inputMode="tel"
              autoComplete="tel"
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-space-300">{t('Qaysi fanni o‘qiysiz?')}</label>
          <div className="grid grid-cols-3 gap-2">
            {DIRECTIONS.map((d) => {
              const active = form.direction === d.id
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setForm({ ...form, direction: d.id })}
                  className={`p-2.5 rounded-xl border text-center transition-colors ${
                    active ? `${d.ring} ${d.bg}` : 'border-space-600 bg-space-800/60 hover:border-space-500'
                  }`}
                >
                  <div className={`w-9 h-9 mx-auto rounded-lg bg-gradient-to-br ${d.color} flex items-center justify-center text-xs font-extrabold text-white`}>
                    {d.short}
                  </div>
                  <p className={`text-xs font-semibold mt-2 leading-tight ${active ? d.text : 'text-white'}`}>{t(d.label)}</p>
                </button>
              )
            })}
          </div>
        </div>

        <button type="submit" disabled={loading} className="mars-btn w-full gap-2">
          {loading ? <Loader2 size={20} className="animate-spin" /> : <Send size={18} />}
          {t('Ariza yuborish')}
        </button>

        <p className="text-center text-sm text-space-400">
          {t('Login va parolingiz bormi?')}{' '}
          <Link to="/login" className="text-mars-400 font-semibold hover:text-mars-300">{t('Kirish')}</Link>
        </p>
      </form>
    </motion.div>
  )
}
