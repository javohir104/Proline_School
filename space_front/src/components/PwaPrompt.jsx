import { useEffect, useState } from 'react'
import { Download, Bell, X, Share } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { canInstall, enablePush, isIOS, isStandalone, notificationPermission, onPwaChange, promptInstall, pushSupported } from '../utils/pwa'
import { t } from '../i18n'

const HIDE_KEY = 'pwa-prompt-hidden'

// O'quvchiga: ilovani telefonga o'rnatish va to'lov eslatmalarini yoqish
export default function PwaPrompt() {
  const [, force] = useState(0)
  const [hidden, setHidden] = useState(() => localStorage.getItem(HIDE_KEY) === '1')
  const [permission, setPermission] = useState(notificationPermission())

  useEffect(() => onPwaChange(() => force((n) => n + 1)), [])

  // Ruxsat oldin berilgan bo'lsa — obunani jimgina yangilaymiz
  useEffect(() => {
    if (notificationPermission() === 'granted') enablePush({ ask: false }).catch(() => {})
  }, [])

  const standalone = isStandalone()
  const showInstall = !standalone && (canInstall() || isIOS())
  const showPush = pushSupported() && permission === 'default'
  if (hidden || (!showInstall && !showPush)) return null

  const install = async () => {
    if (canInstall()) await promptInstall()
  }

  const turnOn = async () => {
    try {
      const ok = await enablePush()
      setPermission(notificationPermission())
      if (ok) toast.success(t('Bildirishnomalar yoqildi'))
      else toast.error(t('Bildirishnomaga ruxsat berilmadi'))
    } catch {
      toast.error(t('Bildirishnomani yoqib bo‘lmadi'))
    }
  }

  const hide = () => {
    localStorage.setItem(HIDE_KEY, '1')
    setHidden(true)
  }

  return (
    <div className="mb-6 rounded-2xl p-4 bg-mars-600/10 border border-mars-600/40 flex flex-col sm:flex-row sm:items-center gap-3 relative">
      <button onClick={hide} className="absolute top-2 right-2 p-1.5 rounded-lg text-space-400 hover:text-white" title={t('Yopish')}><X size={16} /></button>
      <img src="/icons/icon-192.png" alt="" className="w-12 h-12 rounded-xl shrink-0" />
      <div className="flex-1 min-w-0 pr-6">
        <p className="font-semibold">{t('ProLine ilovasi')}</p>
        <p className="text-sm text-space-300">
          {showInstall && isIOS() && !canInstall()
            ? t('iPhone: pastdagi “Ulashish” tugmasini bosing va “Bosh ekranga qo‘shish”ni tanlang')
            : t('Telefoningizga o‘rnating va to‘lov kuni eslatma oling')}
        </p>
      </div>
      <div className="flex gap-2 flex-wrap">
        {showInstall && canInstall() && (
          <button onClick={install} className="mars-btn px-4 py-2.5 text-sm gap-2"><Download size={16} /> {t('O‘rnatish')}</button>
        )}
        {showInstall && isIOS() && !canInstall() && <Share size={22} className="text-mars-300 self-center" />}
        {showPush && (
          <button onClick={turnOn} className="mars-btn-outline px-4 py-2.5 text-sm gap-2"><Bell size={16} /> {t('Eslatmalarni yoqish')}</button>
        )}
      </div>
    </div>
  )
}
