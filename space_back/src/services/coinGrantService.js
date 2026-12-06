const User = require('../models/User');
const Group = require('../models/Group');
const CoinTransaction = require('../models/CoinTransaction');
const TeacherBudget = require('../models/TeacherBudget');
const AppError = require('../utils/AppError');
const { todayKey } = require('../utils/schedule');

// Ustoz har 14 kunda jami shuncha coin bera oladi (.env orqali o'zgartirsa bo'ladi)
const TEACHER_BUDGET = Number(process.env.TEACHER_COIN_BUDGET) || 700;
const PERIOD_DAYS = Number(process.env.TEACHER_BUDGET_DAYS) || 14;
// Davrlar shu dushanbadan boshlab sanaladi: 5-yanvar, 19-yanvar, ...
const ANCHOR = Date.UTC(2026, 0, 5);
const DAY = 24 * 60 * 60 * 1000;

const keyOf = (ms) => new Date(ms).toISOString().slice(0, 10);

// Joriy davr: { start: 'YYYY-MM-DD', end: 'YYYY-MM-DD' (oxirgi kun) }
const currentPeriod = () => {
  const [y, m, d] = todayKey().split('-').map(Number);
  const today = Date.UTC(y, m - 1, d);
  const index = Math.floor((today - ANCHOR) / (PERIOD_DAYS * DAY));
  const start = ANCHOR + index * PERIOD_DAYS * DAY;
  return { start: keyOf(start), end: keyOf(start + (PERIOD_DAYS - 1) * DAY) };
};

const budgetOf = async (teacherId) => {
  const period = currentPeriod();
  const doc = await TeacherBudget.findOne({ teacher: teacherId, periodStart: period.start }).lean();
  const used = doc?.used || 0;
  return { total: TEACHER_BUDGET, used, remaining: Math.max(0, TEACHER_BUDGET - used), periodStart: period.start, periodEnd: period.end, days: PERIOD_DAYS };
};

// Ustozning guruhlaridagi o'quvchilar ID'lari
const teacherStudentIds = async (teacherId) => {
  const groups = await Group.find({ teacher: teacherId }).select('members.student').lean();
  return [...new Set(groups.flatMap((g) => g.members.map((m) => String(m.student))))];
};

// Limitdan bron qilish: faqat used + value <= TEACHER_BUDGET bo'lsa o'tadi (atomik)
const reserve = async (teacherId, value) => {
  const { start } = currentPeriod();
  await TeacherBudget.updateOne({ teacher: teacherId, periodStart: start }, { $setOnInsert: { used: 0 } }, { upsert: true });
  const doc = await TeacherBudget.findOneAndUpdate(
    { teacher: teacherId, periodStart: start, used: { $lte: TEACHER_BUDGET - value } },
    { $inc: { used: value } },
    { new: true }
  );
  if (!doc) {
    const b = await budgetOf(teacherId);
    throw new AppError(`2 haftalik limit: yana ${b.remaining} coin bera olasiz (${b.periodEnd} gacha)`, 400);
  }
  return start;
};

const release = (teacherId, periodStart, value) =>
  TeacherBudget.updateOne({ teacher: teacherId, periodStart }, { $inc: { used: -value } });

// O'quvchiga coin qo'shadi (ustoz uchun 2 haftalik limit bilan).
const grant = async ({ userId, amount, reason, givenBy, giverRole }) => {
  const value = Number(amount);
  // Coin faqat qo'shiladi — olib qo'yish (minus) yo'q
  if (!Number.isInteger(value) || value <= 0) {
    throw new AppError("Coin miqdori musbat butun son bo'lishi kerak", 400);
  }
  const description = String(reason || '').trim();
  if (description.length < 2) throw new AppError('Sababini yozing', 400);

  const target = await User.findById(userId).select('role');
  if (!target || target.role !== 'user') throw new AppError("O'quvchi topilmadi", 404);

  const isTeacher = giverRole === 'teacher';
  if (isTeacher) {
    const ids = await teacherStudentIds(givenBy);
    if (!ids.includes(String(userId))) throw new AppError('Bu o‘quvchi sizning guruhingizda emas', 403);
  }

  // Ustoz coin bersa — limitdan bron qilamiz (olib qo'yish limitni sarflamaydi)
  const reservedPeriod = isTeacher && value > 0 ? await reserve(givenBy, value) : null;

  const filter = { _id: userId };
  if (value < 0) filter.coinBalance = { $gte: -value };
  const user = await User.findOneAndUpdate(filter, { $inc: { coinBalance: value } }, { new: true }).select('name coinBalance');
  if (!user) {
    if (reservedPeriod) await release(givenBy, reservedPeriod, value);
    throw new AppError("O'quvchida yetarli coin yo'q", 400);
  }

  const transaction = await CoinTransaction.create({
    user: userId,
    type: value > 0 ? 'earn' : 'spend',
    amount: Math.abs(value),
    description: description.slice(0, 200),
    givenBy,
    balanceAfter: user.coinBalance,
  });
  const budget = isTeacher ? await budgetOf(givenBy) : null;
  return { user, transaction, budget };
};

module.exports = { grant, budgetOf, teacherStudentIds, TEACHER_BUDGET };
