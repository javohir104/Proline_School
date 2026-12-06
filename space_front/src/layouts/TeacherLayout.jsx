import { Users, History, ClipboardCheck } from 'lucide-react'
import PanelLayout from './PanelLayout'
import { t } from '../i18n'
import LessonReminder from '../components/LessonReminder'
import { teacherService } from '../services'

const NAV = [
  { name: 'Guruhlar · Davomat', path: '/teacher/groups', icon: ClipboardCheck },
  { name: 'O‘quvchilar', path: '/teacher/students', icon: Users },
  { name: 'Men bergan coinlar', path: '/teacher/history', icon: History },
]

export default function TeacherLayout() {
  return (
    <>
      <LessonReminder role="teacher" loadGroups={teacherService.getGroups} />
      <PanelLayout nav={NAV} title={t('Ustoz paneli')} subtitle="ProLine Core" accent="from-emerald-500 to-teal-700" homePath="/teacher/groups" />
    </>
  )
}
