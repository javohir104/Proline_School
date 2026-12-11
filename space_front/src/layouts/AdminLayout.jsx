import { useEffect, useState } from 'react'
import { LayoutDashboard, Users, GraduationCap, Swords, ShoppingBag, PackageCheck, Layers, Wallet, UserPlus, ClipboardCheck } from 'lucide-react'
import PanelLayout from './PanelLayout'
import { adminService } from '../services'
import { t } from '../i18n'

export default function AdminLayout() {
  const [pending, setPending] = useState(0)
  const [applications, setApplications] = useState(0)

  // Yangi buyurtmalar sonini menyuda ko'rsatish uchun har 20 soniyada tekshiramiz
  useEffect(() => {
    let alive = true
    const check = () => {
      adminService
        .getOrders({ status: 'pending', limit: 1 })
        .then((res) => alive && setPending(res.data.pendingCount || 0))
        .catch(() => {})
      adminService
        .getApplications({ status: 'pending' })
        .then((res) => alive && setApplications(res.data.pendingCount || 0))
        .catch(() => {})
    }
    check()
    const tt = setInterval(check, 20000)
    const onChange = () => check()
    window.addEventListener('orders-changed', onChange)
    window.addEventListener('applications-changed', onChange)
    return () => {
      alive = false
      clearInterval(tt)
      window.removeEventListener('orders-changed', onChange)
      window.removeEventListener('applications-changed', onChange)
    }
  }, [])

  const nav = [
    { name: 'Boshqaruv', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Arizalar', path: '/admin/applications', icon: UserPlus, badge: applications },
    { name: 'Davomat', path: '/admin/attendance', icon: ClipboardCheck },
    { name: 'Guruhlar', path: '/admin/groups', icon: Layers },
    { name: 'To‘lovlar', path: '/admin/payments', icon: Wallet },
    { name: 'Buyurtmalar', path: '/admin/orders', icon: PackageCheck, badge: pending },
    { name: 'Do‘kon', path: '/admin/shop', icon: ShoppingBag },
    { name: 'Foydalanuvchilar', path: '/admin/students', icon: Users },
    { name: 'Ustozlar', path: '/admin/teachers', icon: GraduationCap },
    { name: 'Battle savollari', path: '/admin/questions', icon: Swords },
  ]

  return <PanelLayout nav={nav} title={t('Admin panel')} subtitle="ProLine" accent="from-mars-500 to-mars-800" homePath="/admin/dashboard" />
}
