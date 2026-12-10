const mongoose = require('mongoose');
const User = require('../models/User');
const Group = require('../models/Group');
const CoinTransaction = require('../models/CoinTransaction');
const GroupBudget = require('../models/GroupBudget');
const AppError = require('../utils/AppError');
const { todayKey } = require('../utils/schedule');

// Har bir GURUHGA har 14 kunda shuncha coin ajratiladi (.env orqali o'zgartirsa bo'ladi).
// Coin ustozga emas, guruhga beriladi: guruhga biriktirilgan ustoz shu limitdan
// faqat shu guruh o'quvchilariga coin bera oladi.
const GROUP_BUDGET = Number(process.env.GROUP_COIN_BUDGET || process.env.TEACHER_COIN_BUDGET) || 700;
const PERIOD_DAYS = Number(process.env.GROUP_BUDGET_DAYS || process.env.TEACHER_BUDGET_DAYS) || 14;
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

const toBudget = (used, period) => ({
  total: GROUP_BUDGET,
  used,
  remaining: Math.max(0, GROUP_BUDGET - used),
  periodStart: period.start,
  periodEnd: period.end,
  days: PERIOD_DAYS,
});

// Bir nechta guruhning joriy davrdagi limiti: { [groupId]: budget }
const budgetsOf = async (groupIds) => {
  const period = currentPeriod();
  const docs = await GroupBudget.find({ group: { $in: groupIds }, periodStart: period.start }).select('group used').lean();
  const usedBy = Object.fromEntries(docs.map((d) => [String(d.group), d.used || 0]));
  return Object.fromEntries(groupIds.map((id) => [String(id), toBudget(usedBy[String(id)] || 0, period)]));
};

const budgetOf = async (groupId) => (await budgetsOf([groupId]))[String(groupId)];

// Limitdan bron qilish: faqat used + value <= GROUP_BUDGET bo'lsa o'tadi (atomik)
const reserve = async (group, value) => {
  const { start } = currentPeriod();
  await GroupBudget.updateOne({ group: group._id, periodStart: start }, { $setOnInsert: { used: 0 } }, { upsert: true });
  const doc = await GroupBudget.findOneAndUpdate(
    { group: group._id, periodStart: start, used: { $lte: GROUP_BUDGET - value } },
    { $inc: { used: value } },
    { new: true }
  );
  if (!doc) {
    const b = await budgetOf(group._id);
    throw new AppError(`"${group.name}" guruhida ${b.remaining} coin qoldi (${b.periodEnd} gacha)`, 400);
  }
  return start;
};

const release = (groupId, periodStart, value) =>
  GroupBudget.updateOne({ group: groupId, periodStart }, { $inc: { used: -value } });

// O'quvchiga coin qo'shadi. Ustoz — faqat o'ziga biriktirilgan guruh limitidan,
// faqat shu guruh a'zosiga. Admin — limitsiz.
const grant = async ({ userId, groupId, amount, reason, givenBy, giverRole }) => {
  const value = Number(amount);
  // Coin faqat qo'shiladi — olib qo'yish (minus) yo'q
  if (!Number.isInteger(value) || value <= 0) {
    throw new AppError("Coin miqdori musbat butun son bo'lishi kerak", 400);
  }
  const description = String(reason || '').trim();
  if (description.length < 2) throw new AppError('Sababini yozing', 400);

  const target = await User.findById(userId).select('role');
  if (!target || target.role !== 'user') throw new AppError("O'quvchi topilmadi", 404);

  let group = null;
  if (giverRole === 'teacher') {
    if (!mongoose.isValidObjectId(groupId)) throw new AppError('Guruhni tanlang', 400);
    group = await Group.findById(groupId).select('name teacher members.student').lean();
    if (!group) throw new AppError('Guruh topilmadi', 404);
    if (String(group.teacher) !== String(givenBy)) throw new AppError('Bu guruh sizga biriktirilmagan', 403);
    if (!group.members.some((m) => String(m.student) === String(userId))) {
      throw new AppError('Bu o‘quvchi shu guruhda emas', 403);
    }
  }

  const reservedPeriod = group ? await reserve(group, value) : null;

  const user = await User.findOneAndUpdate({ _id: userId }, { $inc: { coinBalance: value } }, { new: true }).select('name coinBalance');
  if (!user) {
    if (reservedPeriod) await release(group._id, reservedPeriod, value);
    throw new AppError("O'quvchi topilmadi", 404);
  }

  const transaction = await CoinTransaction.create({
    user: userId,
    type: 'earn',
    amount: value,
    description: description.slice(0, 200),
    givenBy,
    group: group?._id || null,
    balanceAfter: user.coinBalance,
  });
  const budget = group ? { group: String(group._id), ...(await budgetOf(group._id)) } : null;
  return { user, transaction, budget };
};

module.exports = { grant, budgetOf, budgetsOf, GROUP_BUDGET };
