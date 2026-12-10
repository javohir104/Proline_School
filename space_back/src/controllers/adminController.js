const User = require('../models/User');
const Battle = require('../models/Battle');
const BattleQuestion = require('../models/BattleQuestion');
const Purchase = require('../models/Purchase');
const ShopProduct = require('../models/ShopProduct');
const shopService = require('../services/shopService');
const userService = require('../services').userService;
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { generateLogin, generatePassword, normalizePhone } = require('../utils/credentials');
const Group = require('../models/Group');
const { DIRECTIONS } = require('../config/directions');

exports.dashboardStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalTeachers,
    totalBattles,
    activeBattles,
    botBattles,
    totalQuestions,
    totalProducts,
    pendingOrders,
    completedOrders,
    byDirection,
    coins,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: 'teacher' }),
    Battle.countDocuments({ status: 'finished' }),
    Battle.countDocuments({ status: 'active' }),
    Battle.countDocuments({ status: 'finished', isBot: true }),
    BattleQuestion.countDocuments(),
    ShopProduct.countDocuments({ isActive: true }),
    Purchase.countDocuments({ status: 'pending' }),
    Purchase.countDocuments({ status: 'completed' }),
    User.aggregate([{ $match: { role: 'user' } }, { $group: { _id: '$direction', count: { $sum: 1 } } }]),
    User.aggregate([{ $match: { role: 'user' } }, { $group: { _id: null, total: { $sum: '$coinBalance' } } }]),
  ]);
  res.status(200).json({
    success: true,
    stats: {
      totalUsers,
      totalTeachers,
      totalBattles,
      activeBattles,
      botBattles,
      totalQuestions,
      totalProducts,
      pendingOrders,
      completedOrders,
      totalCoins: coins[0]?.total || 0,
      usersByDirection: Object.fromEntries(byDirection.map((d) => [d._id, d.count])),
    },
  });
});

exports.blockUser = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id).select('role');
  if (!target) throw new AppError('Foydalanuvchi topilmadi', 404);
  if (target.role === 'admin') throw new AppError("Adminni bloklab bo'lmaydi", 400);
  const user = await userService.blockUser(req.params.id, Boolean(req.body.block));
  res.status(200).json({ success: true, user });
});

// Rolni o'zgartirish: o'quvchi <-> ustoz <-> admin
exports.changeRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['user', 'teacher', 'admin'].includes(role)) throw new AppError("Noto'g'ri rol", 400);
  if (String(req.params.id) === String(req.user.id)) {
    throw new AppError("O'zingizning rolingizni o'zgartira olmaysiz", 400);
  }
  const target = await User.findById(req.params.id);
  if (!target || target.role === 'bot') throw new AppError('Foydalanuvchi topilmadi', 404);
  const mainAdmin = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  if (mainAdmin && target.email === mainAdmin && role !== 'admin') {
    throw new AppError("Asosiy admin rolini o'zgartirib bo'lmaydi", 400);
  }
  target.role = role;
  if (role !== 'user') target.isBlocked = false;
  await target.save();
  if (role !== 'user') await Group.updateMany({ 'members.student': target._id }, { $pull: { members: { student: target._id } } });
  if (role !== 'teacher') await Group.updateMany({ teacher: target._id }, { $set: { teacher: null } });
  res.status(200).json({ success: true, user: target.toPublicJSON() });
});

// ---- Ustozlar ----
exports.getTeachers = asyncHandler(async (req, res) => {
  const teachers = await User.find({ role: 'teacher' }).select('name email login phone direction isBlocked createdAt +plainPassword').sort({ name: 1 }).lean();
  const CoinTransaction = require('../models/CoinTransaction');
  const given = await CoinTransaction.aggregate([
    { $match: { givenBy: { $in: teachers.map((t) => t._id) }, type: 'earn' } },
    { $group: { _id: '$givenBy', total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);
  const byId = Object.fromEntries(given.map((g) => [String(g._id), g]));
  res.status(200).json({
    success: true,
    teachers: teachers.map((t) => ({ ...t, coinsGiven: byId[String(t._id)]?.total || 0, grants: byId[String(t._id)]?.count || 0 })),
  });
});

// Ustoz qo'shish: ism + telefon -> login (8 raqam) va parol (5 raqam) avtomatik
exports.createTeacher = asyncHandler(async (req, res) => {
  const { name, phone, direction } = req.body;
  if (!name || String(name).trim().length < 2) throw new AppError('Ismni kiriting', 400);
  if (!DIRECTIONS.includes(direction)) throw new AppError('Ustoz qaysi fandan dars berishini tanlang', 400);
  const normalized = phone ? normalizePhone(phone) : null;
  if (phone && !normalized) throw new AppError("Telefon raqam noto'g'ri", 400);
  const login = await generateLogin();
  const password = generatePassword();
  const teacher = await User.create({ name: String(name).trim(), phone: normalized, direction, login, password, plainPassword: password, role: 'teacher' });
  res.status(201).json({ success: true, teacher: teacher.toPublicJSON(), credentials: { login, password } });
});

// Ustoz ma'lumotlari: ism, telefon, fan. Fan o'zgarsa — boshqa fandagi guruhlardan ustoz olib tashlanadi.
exports.updateTeacher = asyncHandler(async (req, res) => {
  const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' });
  if (!teacher) throw new AppError('Ustoz topilmadi', 404);
  const { name, phone, direction } = req.body;
  if (name !== undefined) {
    if (String(name).trim().length < 2) throw new AppError('Ismni kiriting', 400);
    teacher.name = String(name).trim();
  }
  if (phone !== undefined) {
    const normalized = phone ? normalizePhone(phone) : null;
    if (phone && !normalized) throw new AppError("Telefon raqam noto'g'ri", 400);
    teacher.phone = normalized;
  }
  let unassigned = 0;
  if (direction !== undefined) {
    if (!DIRECTIONS.includes(direction)) throw new AppError('Fanni tanlang', 400);
    if (direction !== teacher.direction) {
      const r = await Group.updateMany({ teacher: teacher._id, direction: { $ne: direction } }, { $set: { teacher: null } });
      unassigned = r.modifiedCount;
    }
    teacher.direction = direction;
  }
  await teacher.save();
  res.status(200).json({ success: true, teacher: teacher.toPublicJSON(), unassignedGroups: unassigned });
});

// Ustozlikdan olish -> oddiy foydalanuvchi bo'lib qoladi va bloklanadi
exports.removeTeacher = asyncHandler(async (req, res) => {
  const teacher = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'teacher' },
    { $set: { role: 'user', isBlocked: true } },
    { new: true }
  );
  if (!teacher) throw new AppError('Ustoz topilmadi', 404);
  await Group.updateMany({ teacher: teacher._id }, { $set: { teacher: null } });
  res.status(200).json({ success: true, message: "Ustoz o'chirildi" });
});

// ---- Do'kon ----
exports.getProducts = asyncHandler(async (req, res) => {
  const data = await shopService.getAll({ includeInactive: true });
  res.status(200).json({ success: true, ...data });
});

exports.createProduct = asyncHandler(async (req, res) => {
  const product = await shopService.create(req.body);
  res.status(201).json({ success: true, product });
});

exports.updateProduct = asyncHandler(async (req, res) => {
  const product = await shopService.update(req.params.id, req.body);
  res.status(200).json({ success: true, product });
});

exports.adjustStock = asyncHandler(async (req, res) => {
  const product = await shopService.adjustStock(req.params.id, req.body.delta);
  res.status(200).json({ success: true, product });
});

exports.deleteProduct = asyncHandler(async (req, res) => {
  await shopService.delete(req.params.id);
  res.status(200).json({ success: true, message: "Mahsulot o'chirildi" });
});

// ---- Buyurtmalar ----
exports.getOrders = asyncHandler(async (req, res) => {
  const data = await shopService.listOrders(req.query);
  res.status(200).json({ success: true, ...data });
});

exports.approveOrder = asyncHandler(async (req, res) => {
  const order = await shopService.approve(req.params.id, req.user.id);
  res.status(200).json({ success: true, order });
});

exports.rejectOrder = asyncHandler(async (req, res) => {
  const order = await shopService.reject(req.params.id, req.user.id, req.body.note);
  res.status(200).json({ success: true, order });
});
