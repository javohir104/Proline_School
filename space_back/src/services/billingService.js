const Group = require('../models/Group');
const Payment = require('../models/Payment');
const { currentMonthKey, monthKeyOf, monthsBetween } = require('../utils/schedule');

// O'quvchi guruhda qaysi oydan beri to'lashi kerak: guruh boshlangan va o'quvchi qo'shilgan sanalarning kechrog'i
const firstBillableMonth = (group, member) => {
  const start = group.startDate ? new Date(group.startDate) : new Date(member.joinedAt);
  const joined = new Date(member.joinedAt || Date.now());
  return monthKeyOf(start > joined ? start : joined);
};

// { "studentId:groupId:month": paidSum }
const paidMap = async (filter) => {
  const rows = await Payment.aggregate([
    { $match: { ...filter, status: 'paid' } },
    { $group: { _id: { s: '$student', g: '$group', m: '$month' }, sum: { $sum: '$amount' } } },
  ]);
  return Object.fromEntries(rows.map((r) => [`${r._id.s}:${r._id.g}:${r._id.m}`, r.sum]));
};

const paidFor = async (studentId, groupId, month) => {
  const map = await paidMap({ student: studentId, group: groupId, month });
  return map[`${studentId}:${groupId}:${month}`] || 0;
};

// O'quvchining har bir guruhi bo'yicha oylar holati
const studentBilling = async (studentId) => {
  const groups = await Group.find({ 'members.student': studentId }).populate('teacher', 'name').lean();
  const map = await paidMap({ student: studentId });
  const now = currentMonthKey();
  return groups.map((g) => {
    const member = g.members.find((m) => String(m.student) === String(studentId));
    const from = firstBillableMonth(g, member);
    const months = (from <= now ? monthsBetween(from, now) : [])
      .reverse()
      .map((month) => ({ month, amount: g.price || 0, paid: map[`${studentId}:${g._id}:${month}`] || 0 }));
    const { members, ...group } = g;
    return { group, months };
  });
};

// Berilgan oy uchun qarzdorlar
const debtors = async (month) => {
  const groups = await Group.find({ price: { $gt: 0 } }).populate('members.student', 'name phone login avatar role').lean();
  const map = await paidMap({ month });
  const list = [];
  for (const g of groups) {
    for (const m of g.members) {
      if (!m.student || m.student.role !== 'user') continue;
      if (firstBillableMonth(g, m) > month) continue;
      const paid = map[`${m.student._id}:${g._id}:${month}`] || 0;
      if (paid < g.price) {
        list.push({ student: m.student, group: { _id: g._id, name: g.name, price: g.price }, amount: g.price, paid, debt: g.price - paid });
      }
    }
  }
  return list.sort((a, b) => a.student.name.localeCompare(b.student.name));
};

module.exports = { studentBilling, debtors, paidFor, firstBillableMonth };
