import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import AttendanceJournal from '../components/AttendanceJournal'
import { adminService, teacherService } from '../services'
import { t } from '../i18n'

// /teacher/groups/:id — ustoz davomat qiladi
// /admin/groups/:id/attendance — admin ko'radi (o'zgartira ham oladi)
export default function GroupAttendance({ admin = false }) {
  const { id } = useParams()
  const service = admin ? adminService : teacherService

  const load = useCallback((month) => service.getGroupAttendance(id, month), [service, id])
  // Admin ham teacher endpointi orqali tuzata oladi (backend admin rolini ham qabul qiladi)
  const mark = useCallback((data) => teacherService.markAttendance(id, data), [id])

  return (
    <div className="space-y-4">
      <Link to={admin ? '/admin/groups' : '/teacher/groups'} className="inline-flex items-center gap-2 text-sm text-space-400 hover:text-white">
        <ArrowLeft size={16} /> {t('Guruhlar')}
      </Link>
      <AttendanceJournal groupId={id} load={load} mark={mark} />
    </div>
  )
}
