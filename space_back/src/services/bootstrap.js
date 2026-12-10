const User = require('../models/User');

// .env dagi ADMIN_EMAIL / ADMIN_PASSWORD bo'yicha admin akkauntini ta'minlaydi.
// Akkaunt bo'lmasa yaratadi; bo'lsa admin qiladi. Parol faqat yaratishda
// yoki ADMIN_RESET_PASSWORD=true bo'lsa yangilanadi.
const ensureAdmin = async () => {
  // email endi ixtiyoriy (sparse) — eski unique indeksni yangilaymiz
  try {
    await User.syncIndexes();
  } catch (e) {
    console.warn('User indekslarini yangilab bo‘lmadi:', e.message);
  }
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;

  const existing = await User.findOne({ email }).select('+password');
  if (!existing) {
    await User.create({ name: process.env.ADMIN_NAME || 'Admin', email, password, role: 'admin' });
    console.log(`Admin akkaunti yaratildi: ${email}`);
    return;
  }
  let changed = false;
  if (existing.role !== 'admin') {
    existing.role = 'admin';
    changed = true;
  }
  if (existing.isBlocked) {
    existing.isBlocked = false;
    changed = true;
  }
  if (process.env.ADMIN_RESET_PASSWORD === 'true') {
    existing.password = password;
    changed = true;
  }
  if (changed) {
    await existing.save();
    console.log(`Admin akkaunti yangilandi: ${email}`);
  }
};

// Guruh a'zolari faqat o'quvchilar bo'ladi: avval o'quvchi bo'lib, keyin ustoz/admin
// qilingan odamlar (eski ma'lumot) guruhlardan chiqariladi.
const cleanGroupMembers = async () => {
  const Group = require('../models/Group');
  const nonStudents = await User.find({ role: { $ne: 'user' } }).distinct('_id');
  if (!nonStudents.length) return;
  const r = await Group.updateMany(
    { 'members.student': { $in: nonStudents } },
    { $pull: { members: { student: { $in: nonStudents } } } }
  );
  if (r.modifiedCount) console.log(`Guruhlardan o'quvchi bo'lmagan a'zolar chiqarildi: ${r.modifiedCount} ta guruh`);
};

module.exports = { ensureAdmin, cleanGroupMembers };
