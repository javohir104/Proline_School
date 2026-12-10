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

// Chalkashtirmaydigan kichik harflar (l, o, i, q kabi raqamga o'xshaganlari yo'q)
const LETTERS = 'abcdefghjkmnprstuvxyz';
const letters = (n) => Array.from({ length: n }, () => LETTERS[crypto.randomInt(0, LETTERS.length)]).join('');

// Tushunarli parol: 2 ta harf + 4 ta raqam, masalan "km4827"
const generatePassword = () => letters(2) + digits(4);

const normalizePhone = (phone) => {
  const d = String(phone || '').replace(/\D/g, '');
  if (d.length === 9) return `+998${d}`;
  if (d.length === 12 && d.startsWith('998')) return `+${d}`;
  return null;
};

module.exports = { generateLogin, generatePassword, normalizePhone };
