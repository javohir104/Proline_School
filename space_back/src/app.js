const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const xss = require('xss-clean');
const mongoSanitize = require('express-mongo-sanitize');
const { connectDB, isDbConnected, getDbError, explain } = require('./config/db');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const coinRoutes = require('./routes/coins');
const shopRoutes = require('./routes/shop');
const leaderboardRoutes = require('./routes/leaderboard');
const adminRoutes = require('./routes/admin');
const battleRoutes = require('./routes/battles');
const teacherRoutes = require('./routes/teacher');
const groupRoutes = require('./routes/groups');
const paymentRoutes = require('./routes/payments');
const premiumRoutes = require('./routes/premium');
const pushRoutes = require('./routes/push');
const errorHandler = require('./middleware/error');

require('dotenv').config();

const app = express();

connectDB({ retry: true });

// Mahsulot rasmlari base64 ko'rinishida keladi — faqat shu yo'l uchun kattaroq limit
app.use('/api/admin/products', express.json({ limit: '2mb' }));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || '*' }));
app.use(morgan('dev'));
app.use(mongoSanitize());
app.use(xss());

app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'Server is running', database: isDbConnected() ? 'connected' : 'disconnected' });
});

// Baza ulanmagan bo'lsa, so'rov 10 soniya osilib qolmasin — darhol tushunarli javob qaytaramiz
app.use('/api', (req, res, next) => {
  if (isDbConnected()) return next();
  const hint = explain(getDbError() || '');
  return res.status(503).json({
    success: false,
    message: "Ma'lumotlar bazasiga ulanib bo'lmadi. Birozdan keyin qayta urinib ko'ring.",
    ...(process.env.NODE_ENV === 'development' && hint && { hint }),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/coins', coinRoutes);
app.use('/api/shop', shopRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/battles', battleRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/premium', premiumRoutes);
app.use('/api/push', pushRoutes);

app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.use(errorHandler);

module.exports = app;
