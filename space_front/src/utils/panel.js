// marsit.uz kabi alohida manzillar:
//   proline.uz        -> o'quvchilar
//   core.proline.uz   -> ustozlar paneli   (ustoz.* ham ishlaydi)
//   admin.proline.uz  -> admin paneli
// Lokal ishlaganda: localhost:5173/teacher va /admin manzillari.
export const getPanelFromHost = (hostname = window.location.hostname) => {
  if (hostname.startsWith('admin.')) return 'admin'
  if (hostname.startsWith('core.') || hostname.startsWith('ustoz.')) return 'teacher'
  return 'student'
}

export const HOME_BY_ROLE = {
  admin: '/admin/dashboard',
  teacher: '/teacher/groups',
  user: '/user/dashboard',
}

export const homeForRole = (role) => HOME_BY_ROLE[role] || HOME_BY_ROLE.user
