import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import LessonReminder from '../components/LessonReminder'
import PaymentBanner from '../components/PaymentBanner'
import PwaPrompt from '../components/PwaPrompt'
import useBilling from '../hooks/useBilling'
import { Avatar } from '../components/ui'
import { isPremium } from '../utils/premium'
import { motion, AnimatePresence } from 'framer-motion'
import Logo from '../components/ui/Logo'
import {
  Home,
  Swords,
  UserCircle,
  Coins,
  ShoppingBag,
  Trophy,
  CalendarCheck,
  Wallet,
  Menu,
  X,
  LogOut,
  Crown,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { studentService } from '../services'
import { getDirection } from '../utils/directions'
import { t } from '../i18n'
import LanguageSwitcher from '../components/LanguageSwitcher'
import { confirmDialog } from '../components/ConfirmDialog'

const NAV_ITEMS = [
  { name: 'Bosh sahifa', path: '/user/dashboard', icon: Home },
  { name: 'Darslarim', path: '/user/lessons', icon: CalendarCheck },
  { name: 'To‘lovlar', path: '/user/payments', icon: Wallet },
  { name: 'Battle', path: '/user/battle', icon: Swords },
  { name: 'Reyting', path: '/user/leaderboard', icon: Trophy },
  { name: 'Do‘kon', path: '/user/shop', icon: ShoppingBag },
  { name: 'Coinlar', path: '/user/coins', icon: Coins },
  { name: 'Premium', path: '/user/premium', icon: Crown, premium: true },
  { name: 'Profil', path: '/user/profile', icon: UserCircle },
]

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const { user, logout } = useAuth()
  const askLogout = async () => {
    if (await confirmDialog({ title: 'Rostdan ham chiqmoqchimisiz?', message: t('Qayta kirish uchun login va parol kerak bo‘ladi.'), confirmText: 'Chiqish', danger: true })) logout()
  }
  const isStudent = user?.role === 'user'
  const { billing } = useBilling({ enabled: isStudent })

  return (
    <div className="min-h-screen text-white flex">
      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-space-800/95 backdrop-blur-xl border-r border-space-700 transform transition-transform duration-300 ease-in-out flex flex-col
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}
      >
        <div className="flex items-center justify-between h-16 px-6 border-b border-space-700">
          <Link to="/user/dashboard" className="flex items-center gap-2">
            <Logo className="w-9 h-9" withText glow />
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="md:hidden p-2 hover:bg-space-700 rounded-lg text-white">
            <X size={24} />
          </button>
        </div>

        <nav className="p-4 space-y-1 flex-1 overflow-y-auto">
          {NAV_ITEMS.map((item, i) => {
            const Icon = item.icon
            const isActive =
              location.pathname === item.path ||
              (item.path !== '/user/dashboard' && location.pathname.startsWith(item.path))
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className="block"
              >
                <motion.div
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + i * 0.04 }}
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.97 }}
                  className={`relative flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-mars-600/30 to-mars-600/5 text-white border border-mars-500/40 shadow-lg shadow-mars-900/30'
                      : item.premium
                        ? 'text-amber-300 hover:bg-amber-500/10'
                        : 'text-space-400 hover:text-white hover:bg-space-700/50'
                  }`}
                >
                  {isActive && (
                    <motion.span layoutId="main-active" className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-mars-400 to-mars-700" />
                  )}
                  <Icon size={20} className={isActive ? 'text-mars-300' : ''} />
                  {t(item.name)}
                  {item.premium && isPremium(user) && <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">{t('Faol')}</span>}
                </motion.div>
              </Link>
            )
          })}
        </nav>

        <div className="p-6 border-t border-space-700">
          <div className="flex items-center gap-3 mb-4 p-3 rounded-xl bg-space-700/50">
            <Avatar name={user?.name} src={user?.avatar} user={user} online={false} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate text-white">{user?.name || t('Foydalanuvchi')}</p>
              <p className={`text-xs truncate ${getDirection(user?.direction).text}`}>{t(getDirection(user?.direction).label)}</p>
            </div>
          </div>
          <button
            onClick={askLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-mars-400 hover:bg-space-700/50 transition-colors"
          >
            <LogOut size={20} />
            {t('Chiqish')}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0 min-h-screen">
        <header className="sticky top-0 z-30 bg-space-900/70 backdrop-blur-xl border-b border-space-700/70">
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-mars-500/60 to-transparent" />
          <div className="flex items-center justify-between px-6 py-4 md:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="md:hidden p-2 text-white hover:bg-space-800 rounded-lg"
              >
                <Menu size={24} />
              </button>
              <motion.h1
                key={getPageTitle(location.pathname)}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-lg font-semibold"
              >
                {t(getPageTitle(location.pathname))}
              </motion.h1>
            </div>
            <div className="flex items-center gap-3">
              <LanguageSwitcher compact />
              <Link
                to="/user/coins"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 text-sm font-semibold"
                title={t('Coin balansi')}
              >
                <Coins size={16} />
                {user?.coinBalance ?? 0}
              </Link>
              <span className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-mars-600/15 border border-mars-600/40 text-mars-300 text-sm font-semibold" title={t('Tajriba (XP)')}>
                {user?.xp ?? 0} XP
              </span>
              <Link to="/user/profile" className="ml-1">
                <Avatar name={user?.name} src={user?.avatar} user={user} size="w-8 h-8" online={false} />
              </Link>
            </div>
          </div>
        </header>

        <main className="p-6 md:p-8 flex-1">
          {isStudent && <LessonReminder role="student" loadGroups={studentService.getMyGroups} />}
          {isStudent && <PaymentBanner billing={billing} />}
          {isStudent && <PwaPrompt />}
          <motion.div
            key={location.pathname}
            className="page-anim"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}

function getPageTitle(path) {
  if (path.includes('/dashboard')) return 'Bosh sahifa'
  if (path.includes('/battle')) return 'Battle'
  if (path.includes('/profile')) return 'Profil'
  if (path.includes('/coins')) return 'Coinlar'
  if (path.includes('/shop')) return 'Do‘kon'
  if (path.includes('/leaderboard')) return 'Reyting'
  if (path.includes('/lessons')) return 'Darslarim'
  if (path.includes('/payments')) return 'To‘lovlar'
  if (path.includes('/premium')) return 'Premium'
  return 'ProLine'
}
