import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import AuthLayout from './layouts/AuthLayout'
import MainLayout from './layouts/MainLayout'
import AdminLayout from './layouts/AdminLayout'
import TeacherLayout from './layouts/TeacherLayout'
import Login from './pages/Login'
import Register from './pages/Register'
import UserDashboard from './pages/UserDashboard'
import Battle from './pages/Battle'
import BattleRoom from './pages/BattleRoom'
import Profile from './pages/Profile'
import Coins from './pages/Coins'
import Shop from './pages/Shop'
import Leaderboard from './pages/Leaderboard'
import AdminDashboard from './pages/AdminDashboard'
import AdminStudents from './pages/AdminStudents'
import AdminTeachers from './pages/AdminTeachers'
import AdminQuestions from './pages/AdminQuestions'
import AdminShop from './pages/AdminShop'
import AdminOrders from './pages/AdminOrders'
import TeacherStudents from './pages/TeacherStudents'
import GrantHistory from './pages/GrantHistory'
import TeacherGroups from './pages/TeacherGroups'
import GroupAttendance from './pages/GroupAttendance'
import AdminGroups from './pages/AdminGroups'
import AdminPayments from './pages/AdminPayments'
import AdminApplications from './pages/AdminApplications'
import AdminAttendance from './pages/AdminAttendance'
import Payments from './pages/Payments'
import MyLessons from './pages/MyLessons'
import Premium from './pages/Premium'
import { routes } from './utils/routes'
import { getPanelFromHost, homeForRole } from './utils/panel'

const PANEL = getPanelFromHost()

function Spinner() {
  return (
    <div className="min-h-screen flex items-center justify-center text-white">
      <div className="w-8 h-8 border-2 border-mars-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

// Faqat ko'rsatilgan rollar kira oladi; boshqalar o'z paneliga yo'naltiriladi
function RoleRoute({ roles, children }) {
  const { token, user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!token) return <Navigate to={routes.LOGIN} replace />
  if (roles && !roles.includes(user?.role)) return <Navigate to={homeForRole(user?.role)} replace />
  return children
}

// Bosh sahifa: subdomen (admin./core.) yoki rol bo'yicha
function HomeRedirect() {
  const { token, user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!token) return <Navigate to={routes.LOGIN} replace />
  if (PANEL === 'admin' && user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />
  if (PANEL === 'teacher' && ['teacher', 'admin'].includes(user?.role)) return <Navigate to="/teacher/groups" replace />
  return <Navigate to={homeForRole(user?.role)} replace />
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path={routes.LOGIN} element={<AuthLayout><Login /></AuthLayout>} />
        <Route path={routes.REGISTER} element={<AuthLayout><Register /></AuthLayout>} />

        {/* O'quvchi */}
        <Route path="/user/*" element={<RoleRoute roles={['user', 'admin']}><MainLayout /></RoleRoute>}>
          <Route path="dashboard" element={<UserDashboard />} />
          <Route path="battle" element={<Battle />} />
          <Route path="battle/:id" element={<BattleRoom />} />
          <Route path="profile" element={<Profile />} />
          <Route path="coins" element={<Coins />} />
          <Route path="shop" element={<Shop />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="lessons" element={<MyLessons />} />
          <Route path="payments" element={<Payments />} />
          <Route path="premium" element={<Premium />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* Ustoz paneli (core) */}
        <Route path="/teacher/*" element={<RoleRoute roles={['teacher', 'admin']}><TeacherLayout /></RoleRoute>}>
          <Route path="groups" element={<TeacherGroups />} />
          <Route path="groups/:id" element={<GroupAttendance />} />
          <Route path="students" element={<TeacherStudents />} />
          <Route path="history" element={<GrantHistory />} />
          <Route path="*" element={<Navigate to="groups" replace />} />
        </Route>

        {/* Admin paneli */}
        <Route path="/admin/*" element={<RoleRoute roles={['admin']}><AdminLayout /></RoleRoute>}>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="applications" element={<AdminApplications />} />
          <Route path="attendance" element={<AdminAttendance />} />
          <Route path="groups" element={<AdminGroups />} />
          <Route path="groups/:id/attendance" element={<GroupAttendance admin />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="shop" element={<AdminShop />} />
          <Route path="students" element={<AdminStudents />} />
          <Route path="teachers" element={<AdminTeachers />} />
          <Route path="questions" element={<AdminQuestions />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* Qisqa manzillar */}
        <Route path="/dashboard" element={<Navigate to="/user/dashboard" replace />} />
        <Route path="/battle" element={<Navigate to="/user/battle" replace />} />
        <Route path="/shop" element={<Navigate to="/user/shop" replace />} />
        <Route path="/leaderboard" element={<Navigate to="/user/leaderboard" replace />} />
        <Route path="/payments" element={<Navigate to="/user/payments" replace />} />
        <Route path="/core" element={<Navigate to="/teacher/groups" replace />} />

        <Route path="/" element={<HomeRedirect />} />
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </BrowserRouter>
  )
}
