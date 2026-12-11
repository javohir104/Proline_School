import api from './api'

export const authService = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    return Promise.resolve()
  },
}

export const userService = {
  getProfile: () => api.get('/users/me'),
  updateProfile: (data) => api.put('/users/me', data),
  getStats: () => api.get('/users/me'),
  getActivity: () => api.get('/results/history'),
}

export const coinService = {
  getBalance: () => api.get('/coins/balance'),
  getTransactions: (params) => api.get('/coins/transactions', { params }),
}

export const shopService = {
  getProducts: () => api.get('/shop'),
  buy: (productId, password) => api.post(`/shop/purchase/${productId}`, { password }),
  getPurchases: () => api.get('/shop/purchases'),
}

export const leaderboardService = {
  getAll: (params) => api.get('/leaderboard', { params }),
  getByType: (type, direction) => api.get('/leaderboard', { params: { type, direction: direction || undefined } }),
}

export const battleService = {
  find: (direction) => api.post('/battles/find', { direction }),
  bot: (direction) => api.post('/battles/bot', { direction }),
  get: (id) => api.get(`/battles/${id}`),
  answer: (id, index, option) => api.post(`/battles/${id}/answer`, { index, option }),
  cancel: (id) => api.post(`/battles/${id}/cancel`),
  history: (params) => api.get('/battles/history', { params }),
  stats: () => api.get('/battles/stats'),
}

export const adminService = {
  getStats: () => api.get('/admin/dashboard-stats'),
  // O'quvchilar
  getStudents: (params) => api.get('/admin/students', { params }),
  giveCoins: (id, amount, reason) => api.post(`/admin/students/${id}/coins`, { amount, reason }),
  blockUser: (id, block) => api.put(`/admin/users/${id}/block`, { block }),
  changeRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  getGrants: (params) => api.get('/admin/grants', { params }),
  // Ustozlar
  getTeachers: () => api.get('/admin/teachers'),
  createTeacher: (data) => api.post('/admin/teachers', data), // { name, phone, direction }
  updateTeacher: (id, data) => api.put(`/admin/teachers/${id}`, data),
  removeTeacher: (id) => api.delete(`/admin/teachers/${id}`),
  // Do'kon
  getProducts: () => api.get('/admin/products'),
  createProduct: (data) => api.post('/admin/products', data),
  updateProduct: (id, data) => api.put(`/admin/products/${id}`, data),
  adjustStock: (id, delta) => api.patch(`/admin/products/${id}/stock`, { delta }),
  deleteProduct: (id) => api.delete(`/admin/products/${id}`),
  // Buyurtmalar
  getOrders: (params) => api.get('/admin/orders', { params }),
  approveOrder: (id) => api.post(`/admin/orders/${id}/approve`),
  rejectOrder: (id, note) => api.post(`/admin/orders/${id}/reject`, { note }),
  // Battle
  getBattleQuestions: (params) => api.get('/admin/battle-questions', { params }),
  createBattleQuestion: (data) => api.post('/admin/battle-questions', data),
  updateBattleQuestion: (id, data) => api.put(`/admin/battle-questions/${id}`, data),
  deleteBattleQuestion: (id) => api.delete(`/admin/battle-questions/${id}`),
  getBattles: (params) => api.get('/admin/battles', { params }),
  // O'quvchi qo'shish: { name, phone, direction, groupId? } -> { student, credentials: { login, password } }
  // Arizalar (ro'yxatdan o'tish)
  getApplications: (params) => api.get('/admin/applications', { params }),
  approveApplication: (id, data) => api.post(`/admin/applications/${id}/approve`, data),
  rejectApplication: (id) => api.post(`/admin/applications/${id}/reject`),
  // Guruhlar: { name, direction, teacher, schedule: { days, startTime, endTime }, price, room, startDate }
  getGroups: (params) => api.get('/admin/groups', { params }),
  getGroup: (id) => api.get(`/admin/groups/${id}`),
  createGroup: (data) => api.post('/admin/groups', data),
  updateGroup: (id, data) => api.put(`/admin/groups/${id}`, data),
  deleteGroup: (id) => api.delete(`/admin/groups/${id}`),
  addGroupStudent: (id, studentId) => api.post(`/admin/groups/${id}/students`, { studentId }),
  removeGroupStudent: (id, studentId) => api.delete(`/admin/groups/${id}/students/${studentId}`),
  getGroupAttendance: (id, month) => api.get(`/admin/groups/${id}/attendance`, { params: { month } }),
  // Barcha guruhlar davomati (kun bo'yicha): { summary, groups: [...] }
  getAttendanceOverview: (date) => api.get('/admin/attendance-overview', { params: { date } }),
  // To'lovlar
  getPayments: (params) => api.get('/admin/payments', { params }),
  createPayment: (data) => api.post('/admin/payments', data), // naqd / karta orqali qo'lda kiritish
  getDebtors: (params) => api.get('/admin/payments/debtors', { params }),
  // Shaxsiy oylik to'lov: har o'quvchiga alohida summa va sana
  getBilling: (params) => api.get('/admin/billing', { params }),
  setBilling: (userId, data) => api.put(`/admin/billing/${userId}`, data), // { amount, nextDue } | { nextDue: null }
}

export const teacherService = {
  getStudents: (params) => api.get('/teacher/students', { params }),
  // group: coin qaysi guruh limitidan beriladi
  giveCoins: (id, amount, reason, group) => api.post(`/teacher/students/${id}/coins`, { amount, reason, group }),
  getGrants: () => api.get('/teacher/grants'),
  // Davomat
  getGroups: () => api.get('/teacher/groups'),
  getGroupAttendance: (id, month) => api.get(`/teacher/groups/${id}/attendance`, { params: { month } }),
  // status: 'present' | 'absent' | null (belgini olib tashlash)
  markAttendance: (id, data) => api.put(`/teacher/groups/${id}/attendance`, data),
}

// O'quvchi tomoni: guruhlar, davomat, to'lovlar
export const studentService = {
  getMyGroups: () => api.get('/groups/my'),
  getMyAttendance: (groupId, month) => api.get(`/groups/${groupId}/attendance/my`, { params: { month } }),
  getMyPayments: () => api.get('/payments/my'),
  // Oylik to'lov holati: { state: 'none'|'upcoming'|'due'|'overdue', debt, dueDate, shopBlocked, ... }
  getBillingStatus: () => api.get('/payments/status'),
  // provider: 'payme' | 'click' -> backend { url } qaytaradi
  checkout: (data) => api.post('/payments/checkout', data),
}

// ProLine Premium
export const premiumService = {
  info: () => api.get('/premium'),
  buy: (password) => api.post('/premium/buy', { password }),
  setFrame: (frame) => api.put('/premium/frame', { frame }),
  stats: () => api.get('/premium/stats'),
}
