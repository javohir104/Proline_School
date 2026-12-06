// Frontend'dagi src/utils/schedule.js bilan bir xil mantiq.
const TZ = process.env.TZ_NAME || 'Asia/Tashkent';

const pad = (n) => String(n).padStart(2, '0');

// O'zbekiston vaqti bo'yicha bugungi sana: YYYY-MM-DD
const todayKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

// O'zbekiston vaqti bo'yicha hozirgi soat: HH:MM
const nowTime = () =>
  new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());

const currentMonthKey = () => todayKey().slice(0, 7);

const monthKeyOf = (date) => {
  const d = new Date(date);
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit' }).format(d).slice(0, 7);
};

const isValidDateKey = (key) => /^\d{4}-\d{2}-\d{2}$/.test(key) && !Number.isNaN(Date.parse(`${key}T00:00:00Z`));
const isValidMonthKey = (key) => /^\d{4}-(0[1-9]|1[0-2])$/.test(key);

// 1 = Dushanba ... 7 = Yakshanba
const isoWeekDayOfKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() || 7;
};

const isLessonDate = (schedule, key) => (schedule?.days || []).includes(isoWeekDayOfKey(key));

// Davomat faqat bugungi dars vaqti ichida ochiq: startTime <= hozir < endTime
const attendanceWindow = (schedule) => {
  const today = todayKey();
  const now = nowTime();
  const lessonToday = isLessonDate(schedule, today);
  const open = lessonToday && now >= schedule.startTime && now < schedule.endTime;
  return { open, lessonToday, now, today, startTime: schedule?.startTime, endTime: schedule?.endTime };
};

const lessonDatesInMonth = (schedule, monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  const result = [];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  for (let d = 1; d <= last; d++) {
    const key = `${y}-${pad(m)}-${pad(d)}`;
    if (isLessonDate(schedule, key)) result.push(key);
  }
  return result;
};

const shiftMonth = (key, delta) => {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
};

// from..to (ikkalasi ham kiradi) oylar ro'yxati
const monthsBetween = (from, to) => {
  const list = [];
  let k = from;
  while (k <= to && list.length < 120) {
    list.push(k);
    k = shiftMonth(k, 1);
  }
  return list;
};

module.exports = { nowTime, attendanceWindow, todayKey, currentMonthKey, monthKeyOf, isValidDateKey, isValidMonthKey, isLessonDate, lessonDatesInMonth, shiftMonth, monthsBetween };
