import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, HelpCircle, Lock, Eye, EyeOff, Loader2, X } from 'lucide-react'
import { t, errorText } from '../i18n'

// Global "Rostdan ham ...?" oynasi. Istalgan joydan chaqiriladi:
//   if (!(await confirmDialog({ title: 'Rostdan ham chiqmoqchimisiz?' }))) return
// Parol so'rash uchun: confirmDialog({ password: true, onConfirm: async (pwd) => { ... } })
// onConfirm xato tashlasa, oyna yopilmaydi va xato matni ko'rsatiladi.
let openDialog = null

export function confirmDialog(options) {
  if (!openDialog) return Promise.resolve(window.confirm(options.title))
  return new Promise((resolve) => openDialog({ ...options, resolve }))
}

export default function ConfirmHost() {
  const [dialog, setDialog] = useState(null)
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    openDialog = (opts) => {
      setPassword('')
      setShow(false)
      setError('')
      setBusy(false)
      setDialog(opts)
    }
    return () => {
      openDialog = null
    }
  }, [])

  useEffect(() => {
    if (dialog?.password) setTimeout(() => inputRef.current?.focus(), 150)
  }, [dialog])

  const close = (result) => {
    if (busy) return
    dialog?.resolve(result)
    setDialog(null)
  }

  const submit = async (e) => {
    e?.preventDefault()
    if (busy) return
    if (dialog.password && !password) {
      setError(t('Parolni kiriting'))
      inputRef.current?.focus()
      return
    }
    if (dialog.onConfirm) {
      setBusy(true)
      setError('')
      try {
        await dialog.onConfirm(password)
      } catch (err) {
        setBusy(false)
        setError(errorText(err, 'Xatolik'))
        setPassword('')
        inputRef.current?.focus()
        return
      }
    }
    dialog.resolve(true)
    setDialog(null)
  }

  useEffect(() => {
    if (!dialog) return
    const onKey = (e) => e.key === 'Escape' && close(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const danger = dialog?.danger
  const Icon = dialog?.password ? Lock : danger ? AlertTriangle : HelpCircle
  const iconCls = danger ? 'bg-red-500/15 text-red-300' : dialog?.password ? 'bg-amber-500/15 text-amber-300' : 'bg-mars-600/15 text-mars-300'

  return (
    <AnimatePresence>
      {dialog && (
        <motion.div
          key="confirm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => close(false)}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
        >
          <motion.form
            onSubmit={submit}
            initial={{ y: 40, scale: 0.95, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 40, scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', damping: 24, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm bg-space-800 border border-space-700 rounded-2xl p-6 space-y-4"
          >
            <button type="button" onClick={() => close(false)} className="absolute top-3 right-3 p-1.5 rounded-lg text-space-400 hover:bg-space-700">
              <X size={18} />
            </button>
            <div className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center ${iconCls}`}>
              <Icon size={26} />
            </div>
            <div className="text-center">
              <p className="text-lg font-bold">{t(dialog.title || 'Rostdan ham davom etmoqchimisiz?')}</p>
              {dialog.message && <p className="text-sm text-space-400 mt-1 whitespace-pre-line">{dialog.message}</p>}
            </div>

            {dialog.password && (
              <div>
                <label className="text-xs text-space-400">{t('Profil parolingiz')}</label>
                <div className="relative mt-1">
                  <input
                    ref={inputRef}
                    type={show ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      setError('')
                    }}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className={`input-field w-full pr-10 ${error ? 'border-red-500/60' : ''}`}
                  />
                  <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-space-400 hover:text-white">
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            <AnimatePresence>
              {error && (
                <motion.p initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: [8, -6, 4, 0] }} exit={{ opacity: 0 }} className="text-sm text-red-400 text-center">
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button type="button" onClick={() => close(false)} disabled={busy} className="mars-btn-outline">
                {t(dialog.cancelText || 'Yo‘q')}
              </button>
              <button
                type="submit"
                disabled={busy}
                className={danger ? 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold bg-red-600 hover:bg-red-500 text-white disabled:opacity-60' : 'mars-btn gap-2'}
              >
                {busy && <Loader2 size={16} className="animate-spin" />}
                {t(dialog.confirmText || 'Ha')}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
