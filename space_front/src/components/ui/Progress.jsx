import { motion } from 'framer-motion'
import { t } from '../../i18n'

export function ProgressBar({ value, max = 100, className = '' }) {
  const percentage = Math.min((value / max) * 100, 100)
  return (
    <div className={`w-full bg-space-700 rounded-full h-2 ${className}`}>
      <motion.div
        animate={{ width: `${percentage}%` }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="h-2 rounded-full bg-mars-600 transition-all duration-1000"
      />
    </div>
  )
}

export function CourseProgress({ lessons, completed }) {
  const total = lessons.length || 1
  const percentage = Math.round((completed / total) * 100)
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-space-400">{t('Progress')}</span>
        <span className="text-white font-medium">{percentage}%</span>
      </div>
      <ProgressBar value={completed} max={total} />
    </div>
  )
}
