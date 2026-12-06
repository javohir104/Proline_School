import StudentCoins from '../components/StudentCoins'
import { teacherService } from '../services'
import { t } from '../i18n'

export default function TeacherStudents() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('O‘quvchilar')}</h1>
        <p className="text-space-400 text-sm">{t('Darsdagi faollik uchun coin bering yoki intizom uchun oling')}</p>
      </div>
      <StudentCoins api={teacherService} />
    </div>
  )
}
