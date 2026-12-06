import { Coins, ShieldCheck } from 'lucide-react'
import StudentCoins from '../components/StudentCoins'
import { adminService } from '../services'
import { t } from '../i18n'

// Yangi o'quvchi faqat "Arizalar" orqali qo'shiladi — bu yerda ro'yxat, coin va rollar
export default function AdminStudents() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('Foydalanuvchilar')}</h1>
        <p className="text-space-400 text-sm">{t('Ro‘yxatdan o‘tganlar. Yangi o‘quvchilar “Arizalar” bo‘limi orqali qo‘shiladi.')}</p>
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
          <Coins size={14} /> {t('+ : coin berish (limitsiz)')}
        </span>
        <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-mars-600/10 border border-mars-600/30 text-mars-300">
          <ShieldCheck size={14} /> {t('Rol: O‘quvchi · Ustoz · Admin')}
        </span>
      </div>
      <StudentCoins api={adminService} canBlock canManage />
    </div>
  )
}
