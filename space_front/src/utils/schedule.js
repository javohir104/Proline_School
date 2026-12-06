// Guruh dars jadvali bilan ishlash uchun yordamchilar.
// Jadval formati (backend bilan bir xil):
//   schedule: { days: [1, 3, 5], startTime: '14:00', endTime: '15:30' }
//   days: 1 = Dushanba ... 7 = Yakshanba
// Backend'dagi src/utils/schedule.js ham shu mantiqda bo'lishi kerak.

import { t } from '../i18n'

export const WEEK_DAYS = [
  { id: 1, short: 'Du', label: 'Dushanba' },
  { id: 2, short: 'Se', label: 'Seshanba' },
  { id: 3, short: 'Ch', label: 'Chorshanba' },
  { id: 4, short: 'Pa', label: 'Payshanba' },
  { id: 5, short: 'Ju', label: 'Juma' },
  { id: 6, short: 'Sh', label: 'Shanba' },
  { id: 7, short: 'Ya', label: 'Yakshanba' },
]

export const DAY_PRESETS = [
  { label: 'Toq kunlar (Du-Ch-Ju)', days: [1, 3, 5] },
  { label: 'Juft kunlar (Se-Pa-Sh)', days: [2, 4, 6] },
  { label: 'Har kuni (Du-Sh)', days: [1, 2, 3, 4, 5, 6] },
]

export const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr']

const pad = (n) => String(n).padStart(2, '0')

// JS getDay(): 0 = Yakshanba -> 7 ga aylantiramiz
export const isoWeekDay = (date) => date.getDay() || 7

export const toDateKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const toMonthKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`

// Dars vaqtlari O'zbekiston vaqti bo'yicha (backend bilan bir xil)
const TZ = 'Asia/Tashkent'
export const tashkentNow = () => {
  const now = new Date()
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now)
  return { date, time }
}
export const todayKey = () => tashkentNow().date

const dayOfKey = (key) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() || 7
}
export const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm || '0:0').split(':').map(Number)
  return h * 60 + m
}

// Bugungi dars holati: 'none' (bugun dars yo'q) | 'before' | 'open' (dars ketyapti) | 'after'
export const lessonState = (schedule) => {
  const { date, time } = tashkentNow()
  if (!schedule?.startTime || !(schedule.days || []).includes(dayOfKey(date))) return { state: 'none', date, time }
  const now = toMinutes(time)
  const start = toMinutes(schedule.startTime)
  const end = toMinutes(schedule.endTime)
  const state = now < start ? 'before' : now < end ? 'open' : 'after'
  return { state, date, time, minutesToStart: start - now }
}

export const parseMonthKey = (key) => {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1)
}

export const shiftMonth = (key, delta) => {
  const d = parseMonthKey(key)
  d.setMonth(d.getMonth() + delta)
  return toMonthKey(d)
}

export const monthLabel = (key) => {
  const d = parseMonthKey(key)
  return `${t(MONTHS[d.getMonth()])} ${d.getFullYear()}`
}

// Berilgan oydagi barcha dars sanalari (YYYY-MM-DD)
export const lessonDatesInMonth = (schedule, monthKey) => {
  const days = schedule?.days || []
  if (!days.length) return []
  const start = parseMonthKey(monthKey)
  const result = []
  const d = new Date(start)
  while (d.getMonth() === start.getMonth()) {
    if (days.includes(isoWeekDay(d))) result.push(toDateKey(d))
    d.setDate(d.getDate() + 1)
  }
  return result
}

export const isLessonDay = (schedule, date = new Date()) => (schedule?.days || []).includes(isoWeekDay(date))

export const daysLabel = (days = []) =>
  WEEK_DAYS.filter((d) => days.includes(d.id))
    .map((d) => t(d.short))
    .join(', ')

export const timeLabel = (schedule) => (schedule?.startTime ? `${schedule.startTime} – ${schedule.endTime || ''}` : '')

// "2026-12-04" -> { day: 4, week: 'Ju' }
export const dateParts = (key) => {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return { day: d, week: t(WEEK_DAYS.find((w) => w.id === isoWeekDay(date))?.short) }
}

export const formatSum = (n) => `${new Intl.NumberFormat('ru-RU').format(n || 0)} ${t('so‘m')}`
