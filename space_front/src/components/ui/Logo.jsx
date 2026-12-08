import { motion } from 'framer-motion'
import { t } from '../../i18n'

// ProLine logotipi: ko'k doira ichida oq bitiruvchi qalpoq (src/assets/image.png asosida)
export function LogoMark({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-label="ProLine" role="img">
      <circle cx="50" cy="50" r="50" fill="#0442A7" />
      <g fill="none" stroke="#fff" strokeWidth="6.2" strokeLinejoin="miter" strokeLinecap="butt">
        <path d="M26 44.5 L50 31 L74 44.5 L50 58 Z" />
        <path d="M36.5 50 V62.5 L50 70.5 L63.5 62.5 V50" />
      </g>
      <path d="M72.4 46 V57" stroke="#fff" strokeWidth="2.4" />
      <path d="M72.4 55.5 L70 62 H74.8 Z" fill="#fff" />
    </svg>
  )
}

export default function Logo({ className = 'w-10 h-10', withText = false, glow = false, textClassName = '' }) {
  return (
    <div className="flex items-center gap-2.5">
      <motion.div
        initial={{ scale: 0.6, opacity: 0, rotate: -30 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        whileHover={{ rotate: -8, scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        className={`shrink-0 rounded-full shadow-lg shadow-mars-700/50 ${glow ? 'logo-glow' : ''} ${className}`}
      >
        <LogoMark className="w-full h-full" />
      </motion.div>
      {withText && (
        <span className={`font-display font-extrabold text-xl tracking-tight ${textClassName}`}>
          {t('Pro')}<span className="text-mars-400">{t('Line')}</span>
        </span>
      )}
    </div>
  )
}
