import { Outlet } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Swords, CalendarCheck, Coins, Trophy } from 'lucide-react'
import Logo, { LogoMark } from '../components/ui/Logo'
import LanguageSwitcher from '../components/LanguageSwitcher'
import { t } from '../i18n'

const FEATURES = [
  { icon: CalendarCheck, text: 'Dars jadvali va davomat' },
  { icon: Swords, text: 'Fanlar bo‘yicha battle' },
  { icon: Coins, text: 'Coin yig‘ing va sovg‘a oling' },
  { icon: Trophy, text: 'Reytingda birinchi bo‘ling' },
]

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-space-900 text-white flex">
      {/* Chap tomon: brend paneli (katta ekranda) */}
      <div className="hidden lg:flex w-[46%] relative overflow-hidden bg-gradient-to-br from-mars-700 via-mars-800 to-mars-950 p-12 flex-col justify-between">
        <div className="absolute -right-32 -top-32 w-[28rem] h-[28rem] rounded-full bg-white/5" />
        <div className="absolute -left-24 bottom-[-10rem] w-[26rem] h-[26rem] rounded-full bg-white/5" />
        <motion.div
          initial={{ opacity: 0, scale: 0.8, rotate: -10 }}
          animate={{ opacity: 0.08, scale: 1, rotate: 0 }}
          transition={{ duration: 0.8 }}
          className="absolute right-[-6rem] top-1/2 -translate-y-1/2 w-[30rem] h-[30rem]"
        >
          <LogoMark className="w-full h-full" />
        </motion.div>

        <Logo className="w-12 h-12" withText textClassName="text-2xl text-white" />

        <div className="relative">
          <h1 className="text-4xl xl:text-5xl font-extrabold leading-tight">
            {t('Bilim — eng kuchli')}
            <br />
            <span className="text-mars-200">{t('qurol.')}</span>
          </h1>
          <p className="text-mars-100/80 mt-4 max-w-md">{t('Darslaringiz, davomatingiz, to‘lovlaringiz va yutuqlaringiz — barchasi bir joyda.')}</p>
          <div className="grid grid-cols-2 gap-3 mt-8 max-w-md">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.text}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.07 }}
                className="flex items-center gap-3 rounded-2xl bg-white/10 backdrop-blur p-3.5 border border-white/10"
              >
                <f.icon size={20} className="text-mars-200 shrink-0" />
                <span className="text-sm font-medium">{t(f.text)}</span>
              </motion.div>
            ))}
          </div>
        </div>

        <p className="text-sm text-mars-100/60 relative">© {new Date().getFullYear()} ProLine</p>
      </div>

      {/* O'ng tomon: forma */}
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between p-5 lg:justify-end">
          <div className="lg:hidden"><Logo className="w-10 h-10" withText /></div>
          <LanguageSwitcher />
        </div>
        <div className="flex-1 flex items-center justify-center px-5 pb-12">
          <div className="w-full max-w-md">{children || <Outlet />}</div>
        </div>
      </div>
    </div>
  )
}
