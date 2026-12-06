import { motion } from 'framer-motion'
import { Crown } from 'lucide-react'
import { frameOf } from '../../utils/premium'

// user berilsa va u Premium bo'lsa — rangli ramka va toj chiqadi
export function Avatar({ src, name, size = 'w-10 h-10', className = '', user = null, online = true }) {
  const initials = name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'U'
  const frame = frameOf(user)
  return (
    <motion.div whileHover={{ scale: 1.05 }} className={`relative ${size} ${className} flex-shrink-0`}>
      <div className={`w-full h-full rounded-full overflow-hidden bg-space-700 ${frame ? `ring-2 ring-offset-2 ring-offset-space-900 ${frame.ring}` : ''}`}>
        {src ? (
          <img src={src} alt={name} className="w-full h-full object-cover" />
        ) : (
          <div className={`w-full h-full flex items-center justify-center text-xs font-bold text-white ${frame ? `bg-gradient-to-br ${frame.grad}` : 'bg-mars-600'}`}>
            {initials}
          </div>
        )}
      </div>
      {frame ? (
        <span className={`absolute -top-2 -right-1.5 w-5 h-5 rounded-full bg-space-900 flex items-center justify-center ${frame.text}`}>
          <Crown size={12} fill="currentColor" />
        </span>
      ) : (
        online && <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 bg-green-400 rounded-full border-2 border-space-900" />
      )}
    </motion.div>
  )
}
