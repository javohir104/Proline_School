import { motion } from 'framer-motion'

export function StatCard({ title, value, subtitle, icon: Icon, trend }) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="glass-card p-6"
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="text-space-400 text-sm">{title}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {subtitle && <p className="text-xs text-space-500 mt-1">{subtitle}</p>}
        </div>
        <div className="w-10 h-10 rounded-xl bg-space-700 flex items-center justify-center text-mars-400">
          <Icon size={20} />
        </div>
      </div>
      {trend && (
        <div className={`flex items-center gap-1 text-xs ${trend.positive ? 'text-green-400' : 'text-red-400'}`}>
          {trend.positive ? '▲' : '▼'} {trend.value}%
        </div>
      )}
    </motion.div>
  )
}

export function MarsCard({ children, className = '', padding = 'p-6' }) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className={`glass-card ${padding} ${className}`}
    >
      {children}
    </motion.div>
  )
}

export function Badge({ label, variant = 'default', className = '' }) {
  const variants = {
    default: 'bg-space-700 text-space-300',
    mars: 'bg-mars-600/20 text-mars-400 border border-mars-600/50',
    success: 'bg-green-500/20 text-green-400 border border-green-500/50',
    warning: 'bg-amber-500/20 text-amber-400 border border-amber-500/50',
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${variants[variant]} ${className}`}
    >
      {label}
    </span>
  )
}
