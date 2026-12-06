import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, LogOut } from 'lucide-react'
import Logo from '../components/ui/Logo'
import { Avatar } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import LanguageSwitcher from '../components/LanguageSwitcher'
import { t } from '../i18n'

// Admin va ustoz panellari uchun umumiy ko'rinish.
// nav: [{ name, path, icon, badge? }], accent: tailwind gradient klasslari
export default function PanelLayout({ nav, title, subtitle, accent = 'from-mars-500 to-mars-700', homePath }) {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const { user, logout } = useAuth()
  const current = nav.find((n) => location.pathname.startsWith(n.path))

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="px-5 pt-6 pb-5">
        <Link to={homePath} className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <Logo className="w-10 h-10" withText />
        </Link>
        <div className={`mt-5 rounded-2xl p-4 bg-gradient-to-br ${accent} relative overflow-hidden`}>
          <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/15" />
          <div className="absolute -right-2 bottom-[-30px] w-20 h-20 rounded-full bg-white/10" />
          <p className="text-[11px] uppercase tracking-[0.15em] text-white/80 font-semibold">{subtitle}</p>
          <p className="text-lg font-extrabold text-white mt-0.5">{title}</p>
        </div>
      </div>

      <nav className="px-3 space-y-1 flex-1 overflow-y-auto">
        {nav.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  isActive ? 'bg-white/[0.07] text-white' : 'text-space-400 hover:text-white hover:bg-white/[0.04]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="panel-active"
                      className={`absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b ${accent}`}
                    />
                  )}
                  <span
                    className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                      isActive ? `bg-gradient-to-br ${accent} text-white shadow-lg` : 'bg-space-700/60 group-hover:bg-space-600'
                    }`}
                  >
                    <Icon size={18} />
                  </span>
                  <span className="flex-1">{t(item.name)}</span>
                  {item.badge > 0 && (
                    <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="p-4 m-3 rounded-2xl bg-space-700/40 border border-space-700">
        <div className="flex items-center gap-3">
          <Avatar name={user?.name} src={user?.avatar} size="w-10 h-10" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{user?.name}</p>
            <p className="text-xs text-space-400 truncate">{user?.email}</p>
          </div>
          <button onClick={logout} className="p-2 rounded-lg text-space-400 hover:text-red-400 hover:bg-red-500/10" title={t('Chiqish')}>
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-space-900 text-white">
      <aside className="hidden md:block fixed inset-y-0 left-0 w-72 bg-space-800/80 backdrop-blur-xl border-r border-space-700/70 z-40">
        {sidebar}
      </aside>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
              onClick={() => setOpen(false)}
            />
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className="fixed inset-y-0 left-0 w-72 bg-space-800 border-r border-space-700 z-50 md:hidden"
            >
              <button onClick={() => setOpen(false)} className="absolute right-3 top-3 p-2 rounded-lg hover:bg-space-700">
                <X size={20} />
              </button>
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="md:pl-72 min-h-screen flex flex-col">
        <header className="sticky top-0 z-30 bg-space-900/75 backdrop-blur-xl border-b border-space-700/70">
          <div className="flex items-center justify-between px-4 md:px-8 h-16">
            <div className="flex items-center gap-3">
              <button onClick={() => setOpen(true)} className="md:hidden p-2 rounded-lg hover:bg-space-800">
                <Menu size={22} />
              </button>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-space-500">{title}</p>
                <h1 className="text-base md:text-lg font-semibold leading-tight">{t(current?.name) || t('Panel')}</h1>
              </div>
            </div>
            <LanguageSwitcher compact />
          </div>
        </header>
        <main className="p-4 md:p-8 flex-1">
          <motion.div key={location.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}
