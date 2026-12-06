// PWA: service worker, "ilovani o'rnatish" va push-bildirishnomalar
import api from '../services/api'

let deferredPrompt = null
const listeners = new Set()
const emit = () => listeners.forEach((fn) => fn())

export const registerServiceWorker = () => {
  if (!('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('SW:', e))
  })
  // Chrome/Android: o'rnatish oynasini keyinroq ko'rsatish uchun saqlab qo'yamiz
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e
    emit()
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    emit()
  })
}

export const onPwaChange = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)

export const canInstall = () => Boolean(deferredPrompt)

export const promptInstall = async () => {
  if (!deferredPrompt) return false
  deferredPrompt.prompt()
  const { outcome } = await deferredPrompt.userChoice
  deferredPrompt = null
  emit()
  return outcome === 'accepted'
}

// ---------- Push ----------
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

export const notificationPermission = () => (pushSupported() ? Notification.permission : 'unsupported')

const urlBase64ToUint8Array = (base64) => {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

// Ruxsat so'raydi va serverga obunani yuboradi. true = muvaffaqiyatli
export const enablePush = async ({ ask = true } = {}) => {
  if (!pushSupported()) return false
  let permission = Notification.permission
  if (permission === 'default' && ask) permission = await Notification.requestPermission()
  if (permission !== 'granted') return false
  const reg = await navigator.serviceWorker.ready
  const { data } = await api.get('/push/key')
  if (!data?.key) return false
  let sub = await reg.pushManager.getSubscription()
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(data.key) })
  }
  await api.post('/push/subscribe', { subscription: sub.toJSON() })
  return true
}
