import { useEffect, useRef } from 'react'
import { toast } from 'react-hot-toast'
import { BellRing, X } from 'lucide-react'
import { lessonState } from '../utils/schedule'
import { t } from '../i18n'

// Dars boshlanishidan necha daqiqa oldin eslatiladi
const REMIND_BEFORE = 10
const STORE_KEY = 'lessonReminders'

const fired = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {}
  } catch {
    return {}
  }
}
const markFired = (key) => {
  const all = fired()
  const today = key.split('|')[1]
  // eski kunlarni tozalaymiz
  const kept = Object.fromEntries(Object.entries(all).filter(([k]) => k.split('|')[1] === today))
  localStorage.setItem(STORE_KEY, JSON.stringify({ ...kept, [key]: 1 }))
}

let audioCtx = null
const unlockAudio = () => {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)()
    if (audioCtx.state === 'suspended') audioCtx.resume()
  } catch {}
}

// Qo'ng'iroq ovozi: 3 marta "ding-dong"
const playBell = () => {
  try {
    unlockAudio()
    const ctx = audioCtx
    ;[0, 0.7, 1.4].forEach((offset) => {
      ;[[880, 0], [660, 0.25]].forEach(([freq, d]) => {
        const start = ctx.currentTime + offset + d
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = freq
        gain.gain.setValueAtTime(0.0001, start)
        gain.gain.exponentialRampToValueAtTime(0.4, start + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45)
        osc.connect(gain).connect(ctx.destination)
        osc.start(start)
        osc.stop(start + 0.5)
      })
    })
  } catch {}
}

const showSystemNotification = (title, body) => {
  if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return
  try {
    new Notification(title, { body, icon: '/logo.svg', tag: title })
  } catch {}
}

// Ustoz: ovoz + vibratsiya + xabar. O'quvchi: saytda xabar.
// loadGroups() -> axios javobi { data: { groups: [{ _id, name, schedule }] } }
export default function LessonReminder({ loadGroups, role }) {
  const groupsRef = useRef([])
  const isTeacher = role === 'teacher'

  useEffect(() => {
    let alive = true
    const refresh = () =>
      loadGroups()
        .then((res) => alive && (groupsRef.current = res.data.groups || []))
        .catch(() => {})

    // Brauzer ovoz va bildirishnomaga faqat foydalanuvchi bosgandan keyin ruxsat beradi
    const onFirstTap = () => {
      unlockAudio()
      if (isTeacher && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {})
    }
    window.addEventListener('pointerdown', onFirstTap, { once: true })

    const notify = (g, kind, minutes) => {
      const title =
        kind === 'soon'
          ? t('{name} darsi {n} daqiqadan keyin boshlanadi', { name: g.name, n: minutes })
          : t('{name} darsi boshlandi!', { name: g.name })
      const body = isTeacher
        ? kind === 'soon'
          ? t('Dars {time} da. Davomat dars vaqtida ochiladi.', { time: g.schedule.startTime })
          : t('Davomatni hozir belgilang — {time} gacha ochiq.', { time: g.schedule.endTime })
        : t('Dars vaqti: {time}. Kechikmang!', { time: `${g.schedule.startTime} – ${g.schedule.endTime}` })

      if (isTeacher) {
        playBell()
        if (navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 600])
      }
      showSystemNotification(title, body)
      toast.custom(
        (tt) => (
          <div className={`max-w-sm w-full glass-card border ${isTeacher ? 'border-emerald-500/40' : 'border-mars-500/40'} p-4 flex gap-3 shadow-2xl transition-opacity ${tt.visible ? 'opacity-100' : 'opacity-0'}`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isTeacher ? 'bg-emerald-500/20 text-emerald-300' : 'bg-mars-600/20 text-mars-300'}`}>
              <BellRing size={20} className="animate-pulse" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm">{title}</p>
              <p className="text-xs text-space-300 mt-0.5">{body}</p>
            </div>
            <button onClick={() => toast.dismiss(tt.id)} className="p-1 h-fit rounded-lg text-space-400 hover:text-white"><X size={16} /></button>
          </div>
        ),
        { duration: isTeacher ? 60000 : 20000, id: `${g._id}-${kind}` }
      )
    }

    const check = () => {
      for (const g of groupsRef.current) {
        const s = lessonState(g.schedule)
        if (s.state === 'before' && s.minutesToStart <= REMIND_BEFORE) {
          const key = `${g._id}|${s.date}|soon`
          if (!fired()[key]) {
            markFired(key)
            notify(g, 'soon', s.minutesToStart)
          }
        } else if (s.state === 'open') {
          const key = `${g._id}|${s.date}|start`
          if (!fired()[key]) {
            markFired(key)
            notify(g, 'start')
          }
        }
      }
    }

    refresh().then(check)
    const tick = setInterval(check, 15000)
    const reload = setInterval(refresh, 5 * 60000)
    return () => {
      alive = false
      clearInterval(tick)
      clearInterval(reload)
      window.removeEventListener('pointerdown', onFirstTap)
    }
  }, [loadGroups, isTeacher])

  return null
}
