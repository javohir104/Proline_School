const crypto = require('crypto');
const User = require('../models/User');

const digits = (n) => Array.from({ length: n }, () => crypto.randomInt(0, 10)).join('');

// 8 xonali takrorlanmas login (0 bilan boshlanmaydi)
const generateLogin = async () => {
  for (let i = 0; i < 20; i++) {
    const login = String(crypto.randomInt(1, 10)) + digits(7);
    if (!(await User.exists({ login }))) return login;
  }
  throw new Error("Login yaratib bo'lmadi");
};

// 5 xonali raqamli parol
const generatePassword = () => digits(5);

const normalizePhone = (phone) => {
  const d = String(phone || '').replace(/\D/g, '');
  if (d.length === 9) return `+998${d}`;
  if (d.length === 12 && d.startsWith('998')) return `+${d}`;
  return null;
};

module.exports = { generateLogin, generatePassword, normalizePhone };
