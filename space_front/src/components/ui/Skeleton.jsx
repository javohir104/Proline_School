import { motion } from 'framer-motion'

export function SkeletonCard({ height = 'h-48' }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`glass-card p-6 ${height} flex flex-col gap-4`}
    >
      <div className="h-4 w-32 skeleton" />
      <div className="h-4 w-full skeleton" />
      <div className="h-4 w-3/4 skeleton" />
      <div className="h-4 w-1/2 skeleton" />
      <div className="flex gap-3">
        <div className="h-4 w-16 skeleton" />
        <div className="h-4 w-16 skeleton" />
        <div className="h-4 w-16 skeleton" />
      </div>
    </motion.div>
  )
}

export function SkeletonList({ count = 5, itemHeight = 'h-20' }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`glass-card p-4 flex items-center gap-4 ${itemHeight}`}>
          <div className="w-12 h-12 skeleton rounded-full" />
          <div className="flex-1 space-y-1">
            <div className="h-4 w-3/4 skeleton" />
            <div className="h-4 w-1/2 skeleton" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function SkeletonStatGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass-card p-6">
          <div className="h-10 w-24 skeleton" />
          <div className="mt-2 h-4 w-full skeleton" />
          <div className="mt-2 h-4 w-2/3 skeleton" />
        </div>
      ))}
    </div>
  )
}
