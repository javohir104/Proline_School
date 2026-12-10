// Shaxsiy oylik to'lov: har bir o'quvchiga admin summa va to'lov sanasini belgilaydi.
// To'lov sanasidan keyin 2 kun ichida to'lanmasa — do'kon (Space shop) bloklanadi.
const mongoose = require('mongoose');
const User = require('../models/User');
const Payment = require('../models/Payment');
const AppError = require('../utils/AppError');
const { todayKey, isValidDateKey } = require('../utils/schedule');

const GRACE_DAYS = Number(process.env.BILLING_GRACE_DAYS) || 2;
const pad = (n) => String(n).padStart(2, '0');

const toUTC = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
const keyOfUTC = (ms) => new Date(ms).toISOString().slice(0, 10);
const addDays = (key, n) => keyOfUTC(toUTC(key) + n * 86400000);
const daysBetween = (a, b) => Math.round((toUTC(b) - toUTC(a)) / 86400000);

// Keyingi oyning shu kuni (oyda bunday kun bo'lmasa — oyning oxirgi kuni)
const nextMonthKey = (key, day) => {
  const [y, m] = key.split('-').map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${pad(nm)}-${pad(Math.min(day, last))}`;
};

const paidForDue = async (studentId, dueDate) => {
  const [row] = await Payment.aggregate([
    { $match: { student: new mongoose.Types.ObjectId(String(studentId)), dueDate, status: 'paid' } },
    { $group: { _id: null, sum: { $sum: '$amount' } } },
  ]);
  return row?.sum || 0;
};

// Oxirgi to'lovlar: { [studentId]: { amount, paidAt, method, dueDate, month } }
const lastPaymentsOf = async (studentIds) => {
  if (!studentIds.length) return {};
  const rows = await Payment.aggregate([
    { $match: { student: { $in: studentIds.map((id) => new mongoose.Types.ObjectId(String(id))) }, status: 'paid' } },
    { $sort: { paidAt: -1, createdAt: -1 } },
    { $group: { _id: '$student', amount: { $first: '$amount' }, paidAt: { $first: '$paidAt' }, method: { $first: '$method' }, dueDate: { $first: '$dueDate' }, month: { $first: '$month' } } },
  ]);
  return Object.fromEntries(rows.map(({ _id, ...r }) => [String(_id), r]));
};

// state: 'none' (belgilanmagan) | 'upcoming' | 'due' (to'lov kuni / 2 kunlik muhlat) | 'overdue' (do'kon bloklangan)
const statusOf = async (user) => {
  const b = user?.billing || {};
  const lastPayment = user?._id ? (await lastPaymentsOf([user._id]))[String(user._id)] || null : null;
  if (!b.nextDue || !b.amount) return { active: false, state: 'none', shopBlocked: false, lastPayment };
  const today = todayKey();
  const paid = await paidForDue(user._id, b.nextDue);
  const debt = Math.max(0, b.amount - paid);
  const graceUntil = addDays(b.nextDue, GRACE_DAYS);
  let state = 'upcoming';
  if (today >= b.nextDue) state = today <= graceUntil ? 'due' : 'overdue';
  return {
    active: true,
    state,
    amount: b.amount,
    paid,
    debt,
    dueDate: b.nextDue,
    day: b.day,
    graceUntil,
    daysLeft: daysBetween(today, b.nextDue), // to'lov kunigacha (manfiy = o'tib ketgan)
    shopBlocked: state === 'overdue' && debt > 0,
    lastPayment,
  };
};

const statusOfId = async (userId) => statusOf(await User.findById(userId).select('billing role'));

// Joriy to'lov sanasi to'liq to'langan bo'lsa — keyingi oyga o'tkazamiz
const settle = async (userId) => {
  for (let i = 0; i < 24; i++) {
    const user = await User.findById(userId).select('billing');
    const b = user?.billing;
    if (!b?.nextDue || !b.amount) return;
    const paid = await paidForDue(userId, b.nextDue);
    if (paid < b.amount) return;
    const day = b.day || Number(b.nextDue.slice(8, 10));
    const moved = await User.updateOne(
      { _id: userId, 'billing.nextDue': b.nextDue },
      { $set: { 'billing.nextDue': nextMonthKey(b.nextDue, day), 'billing.day': day } }
    );
    if (!moved.modifiedCount) return;
  }
};

// Admin: summa va navbatdagi to'lov sanasini belgilaydi (nextDue = null -> o'chiriladi)
const setBilling = async (userId, { amount, nextDue }) => {
  if (!mongoose.isValidObjectId(userId)) throw new AppError('O‘quvchi topilmadi', 404);
  const user = await User.findOne({ _id: userId, role: 'user' });
  if (!user) throw new AppError('O‘quvchi topilmadi', 404);
  if (nextDue === null || nextDue === '') {
    user.billing = { amount: 0, nextDue: null, day: null, notifiedFor: null };
  } else {
    const sum = Math.round(Number(amount));
    if (!Number.isFinite(sum) || sum < 1000) throw new AppError('Summani kiriting (kamida 1 000 so‘m)', 400);
    if (!isValidDateKey(nextDue)) throw new AppError('To‘lov sanasi noto‘g‘ri', 400);
    const changedDate = user.billing?.nextDue !== nextDue;
    user.billing.amount = sum;
    user.billing.nextDue = nextDue;
    user.billing.day = Number(nextDue.slice(8, 10));
    if (changedDate) user.billing.notifiedFor = null;
  }
  user.markModified('billing');
  await user.save();
  await settle(user._id);
  return statusOfId(user._id);
};

// Admin: barcha o'quvchilar va ularning oylik to'lov holati
const listAll = async ({ search } = {}) => {
  const query = { role: 'user' };
  if (search) {
    const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ name: rx }, { login: rx }, { phone: rx }];
  }
  const users = await User.find(query).select('name login phone avatar direction billing premiumUntil premiumFrame isBlocked').sort({ name: 1 }).limit(500).lean();
  const dues = users.filter((u) => u.billing?.nextDue).map((u) => ({ s: u._id, d: u.billing.nextDue }));
  const rows = dues.length
    ? await Payment.aggregate([
        { $match: { status: 'paid', $or: dues.map((x) => ({ student: x.s, dueDate: x.d })) } },
        { $group: { _id: { s: '$student', d: '$dueDate' }, sum: { $sum: '$amount' } } },
      ])
    : [];
  const paidMap = Object.fromEntries(rows.map((r) => [`${r._id.s}:${r._id.d}`, r.sum]));
  const lastMap = await lastPaymentsOf(users.map((u) => u._id));
  const today = todayKey();
  return users.map((u) => {
    const b = u.billing || {};
    const lastPayment = lastMap[String(u._id)] || null;
    let status = { active: false, state: 'none', shopBlocked: false, lastPayment };
    if (b.nextDue && b.amount) {
      const paid = paidMap[`${u._id}:${b.nextDue}`] || 0;
      const debt = Math.max(0, b.amount - paid);
      const graceUntil = addDays(b.nextDue, GRACE_DAYS);
      let state = 'upcoming';
      if (today >= b.nextDue) state = today <= graceUntil ? 'due' : 'overdue';
      status = { active: true, state, amount: b.amount, paid, debt, dueDate: b.nextDue, day: b.day, graceUntil, daysLeft: daysBetween(today, b.nextDue), shopBlocked: state === 'overdue' && debt > 0, lastPayment };
    }
    const { billing, ...rest } = u;
    return { ...rest, billing: status };
  });
};

module.exports = { statusOf, statusOfId, settle, setBilling, listAll, paidForDue, nextMonthKey, addDays, GRACE_DAYS };
