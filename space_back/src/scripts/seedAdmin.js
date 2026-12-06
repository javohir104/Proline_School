// Admin akkauntini .env dagi ADMIN_EMAIL / ADMIN_PASSWORD bo'yicha yaratadi yoki tiklaydi.
// Ishga tushirish: npm run seed:admin   (parolni ham yangilaydi)
require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { ensureAdmin } = require('../services/bootstrap');

const run = async () => {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    console.error(".env faylida ADMIN_EMAIL va ADMIN_PASSWORD yozilmagan");
    process.exit(1);
  }
  process.env.ADMIN_RESET_PASSWORD = 'true';
  await connectDB();
  await ensureAdmin();
  console.log('Tayyor.');
  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error('Seed xatosi:', err.message);
  process.exit(1);
});
