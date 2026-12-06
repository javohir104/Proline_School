const User = require('../models/User');
const CoinTransaction = require('../models/CoinTransaction');
const { grant, budgetOf } = require('../services/coinGrantService');
const Group = require('../models/Group');
const mongoose = require('mongoose');
const { DIRECTIONS } = require('../config/directions');
const asyncHandler = require('../utils/asyncHandler');

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Ustoz va admin uchun o'quvchilar ro'yxati.
// Ustoz faqat O'Z GURUHLARIDAGI o'quvchilarni ko'radi (?group=ID bilan bitta guruh).
exports.getStudents = asyncHandler(async (req, res) => {
  const { search, direction, group } = req.query;
  const isTeacher = req.user.role === 'teacher';
  let role = 'user';
  if (req.user.role === 'admin' && ['user', 'teacher', 'admin', 'all'].includes(req.query.role)) role = req.query.role;
  const query = role === 'all' ? { role: { $in: ['user', 'teacher', 'admin'] } } : { role };

  let groups = null;
  if (isTeacher) {
    groups = await Group.find({ teacher: req.user._id }).select('name direction members.student').sort({ name: 1 }).lean();
    const scoped = mongoose.isValidObjectId(group) ? groups.filter((g) => String(g._id) === String(group)) : groups;
    query._id = { $in: [...new Set(scoped.flatMap((g) => g.members.map((m) => String(m.student))))] };
  } else if (mongoose.isValidObjectId(group)) {
    const g = await Group.findById(group).select('members.student').lean();
    query._id = { $in: (g?.members || []).map((m) => m.student) };
  }
  if (DIRECTIONS.includes(direction)) query.direction = direction;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    query.$or = [{ name: rx }, { email: rx }, { login: rx }, { phone: rx }];
  }
  const fields = 'name email login phone avatar role direction coinBalance xp battleStats isBlocked createdAt premiumUntil premiumFrame';
  const students = await User.find(query)
    .select(req.user.role === 'admin' ? `${fields} +plainPassword` : fields)
    .sort({ name: 1 })
    .limit(300)
    .lean();
  res.status(200).json({
    success: true,
    students,
    budget: isTeacher ? await budgetOf(req.user._id) : null,
    groups: groups ? groups.map((g) => ({ _id: g._id, name: g.name, direction: g.direction, studentsCount: g.members.length })) : undefined,
  });
});

exports.giveCoins = asyncHandler(async (req, res) => {
  const { amount, reason } = req.body;
  const data = await grant({
    userId: req.params.id,
    amount,
    reason,
    givenBy: req.user.id,
    giverRole: req.user.role,
  });
  res.status(200).json({ success: true, ...data });
});

// Men bergan coinlar tarixi (admin uchun — hammaniki)
exports.getGrants = asyncHandler(async (req, res) => {
  const query = req.user.role === 'admin' && req.query.all === 'true' ? { givenBy: { $ne: null } } : { givenBy: req.user.id };
  const transactions = await CoinTransaction.find(query)
    .populate('user', 'name direction')
    .populate('givenBy', 'name role')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.status(200).json({ success: true, transactions });
});
