import { getLocale } from '../i18n'

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('uz-UZ', { style: 'currency', currency: 'UZS' }).format(amount)
}

export const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString(getLocale(), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export const getInitials = (name) => {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export const ROLES = {
  STUDENT: 'student',
  ADMIN: 'admin',
}
