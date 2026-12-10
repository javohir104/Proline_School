const mongoose = require('mongoose');
const User = require('../models/User');
const Group = require('../models/Group');
const AppError = require('../utils/AppError');
const { DIRECTIONS } = require('../config/directions');
const { generateLogin, generatePassword, normalizePhone } = require('../utils/credentials');

const addToGroup = async (groupId, studentId) => {
  if (!mongoose.isValidObjectId(groupId)) throw new AppError('Guruh topilmadi', 404);
  const group = await Group.findById(groupId);
  if (!group) throw new AppError('Guruh topilmadi', 404);
  // Ustoz/admin guruhga o'quvchi bo'lib qo'shilmaydi — avval rolini "o'quvchi" qilish kerak
  if (!mongoose.isValidObjectId(studentId)) throw new AppError('O‘quvchi topilmadi', 404);
  const person = await User.findById(studentId).select('role');
  if (!person) throw new AppError('O‘quvchi topilmadi', 404);
  if (person.role !== 'user') {
    throw new AppError('Bu odam ustoz — o‘quvchi qilib qo‘shish uchun avval rolini “O‘quvchi” qiling', 400);
  }
  if (!group.members.some((m) => String(m.student) === String(studentId))) {
    group.members.push({ student: studentId, joinedAt: new Date() });
    await group.save();
  }
  return group;
};

// O'quvchi akkaunti: login (8 raqam) va parol (5 raqam) avtomatik.
// Parol hash ko'rinishida saqlanadi; avtomatik parolning o'zi esa faqat admin ko'rishi uchun alohida saqlanadi.
const createStudentAccount = async ({ name, phone, direction, groupId }) => {
  if (!name || String(name).trim().length < 2) throw new AppError('Ismni kiriting', 400);
  const normalized = phone ? normalizePhone(phone) : null;
  if (phone && !normalized) throw new AppError("Telefon raqam noto'g'ri", 400);
  const login = await generateLogin();
  const password = generatePassword();
  const user = await User.create({
    name: String(name).trim(),
    phone: normalized,
    direction: DIRECTIONS.includes(direction) ? direction : 'math',
    login,
    password,
    plainPassword: password,
    role: 'user',
  });
  if (groupId) await addToGroup(groupId, user._id);
  return { user, credentials: { login, password } };
};

const resetPassword = async (userId) => {
  const user = await User.findById(userId);
  if (!user || user.role === 'bot') throw new AppError('Foydalanuvchi topilmadi', 404);
  if (user.role === 'admin') throw new AppError('Admin parolini bu yerda o‘zgartirib bo‘lmaydi', 400);
  const password = generatePassword();
  if (!user.login) user.login = await generateLogin();
  user.password = password;
  user.plainPassword = password;
  await user.save();
  return { user, credentials: { login: user.login, password } };
};

module.exports = { createStudentAccount, resetPassword, addToGroup };
